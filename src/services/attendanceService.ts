import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { WorkerAttendanceRecord, AttendanceStatus } from "@/types"

const STORAGE_KEY = "service_safety_worker_attendance_v1"

// Seed sample attendance for the current month so calendar is visually populated
const generateInitialMockAttendance = (): WorkerAttendanceRecord[] => {
  const records: WorkerAttendanceRecord[] = []
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth() // current month
  
  const workerSamples = [
    { id: "w-01", name: "Carlos Mendez", siteId: "job-101", siteName: "Apex Tower Phase 2" },
    { id: "w-02", name: "Jose Luis Ramirez", siteId: "job-101", siteName: "Apex Tower Phase 2" },
    { id: "w-03", name: "Mateo Gutierrez", siteId: "job-101", siteName: "Apex Tower Phase 2" },
    { id: "w-04", name: "Hector Morales", siteId: "job-101", siteName: "Apex Tower Phase 2" },
  ]

  // Populate last 10 workdays
  for (let d = 1; d <= Math.min(today.getDate(), 28); d++) {
    const curDate = new Date(year, month, d)
    const dayOfWeek = curDate.getDay()
    if (dayOfWeek === 0 || dayOfWeek === 6) continue // skip weekends

    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`

    workerSamples.forEach((w, idx) => {
      let status: AttendanceStatus = "present"
      let checkIn = "06:45 AM"
      let checkOut = "03:30 PM"

      // Add realistic variance
      if ((d + idx) % 9 === 0) {
        status = "absent"
        checkIn = ""
        checkOut = ""
      } else if ((d + idx) % 7 === 0) {
        status = "late"
        checkIn = "07:35 AM"
      } else if ((d + idx) % 11 === 0) {
        status = "half_day"
        checkIn = "06:50 AM"
        checkOut = "11:30 AM"
      }

      records.push({
        id: `att-${w.id}-${dateStr}`,
        workerId: w.id,
        workerName: w.name,
        jobSiteId: w.siteId,
        jobSiteName: w.siteName,
        date: dateStr,
        status,
        checkInTime: checkIn || undefined,
        checkOutTime: checkOut || undefined,
        markedBy: "Foreman Marcus Vance",
        companyName: "Titan Concrete & Masonry Contractors LLC",
        createdAt: new Date(curDate.setHours(7, 0, 0)).toISOString(),
      })
    })
  }

  return records
}

class AttendanceService {
  private getLocalRecords(): WorkerAttendanceRecord[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (!stored) {
        const initial = generateInitialMockAttendance()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
        return initial
      }
      return JSON.parse(stored)
    } catch {
      return []
    }
  }

  private saveLocalRecords(records: WorkerAttendanceRecord[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
    } catch (err) {
      console.error("[AttendanceService] LocalStorage save error:", err)
    }
  }

  async getAttendanceRecords(filter?: {
    strict?: boolean
    jobSiteId?: string
    workerId?: string
    date?: string
    month?: string // YYYY-MM
  }): Promise<WorkerAttendanceRecord[]> {
    if (isSupabaseConfigured) {
      try {
        let query = supabase.from("worker_attendance").select("*").order("date", { ascending: false })
        if (filter?.jobSiteId) query = query.eq("job_site_id", filter.jobSiteId)
        if (filter?.workerId) query = query.eq("worker_id", filter.workerId)
        if (filter?.date) query = query.eq("date", filter.date)
        if (filter?.month) {
          query = query.gte("date", `${filter.month}-01`).lte("date", `${filter.month}-31`)
        }

        const { data, error } = await query
        if (!error && data && (filter?.strict || data.length > 0)) {
          return data.map((d) => ({
            id: d.id,
            workerId: d.worker_id,
            workerName: d.worker_name,
            jobSiteId: d.job_site_id,
            jobSiteName: d.job_site_name,
            date: d.date,
            status: d.status,
            checkInTime: d.check_in_time,
            checkOutTime: d.check_out_time,
            notes: d.notes,
            markedBy: d.marked_by,
            companyName: d.company_name,
            createdAt: d.created_at,
          }))
        }
      } catch (err) {
        console.warn("[AttendanceService] Supabase read fallback to local cache:", err)
      }
    }

    if (filter?.strict) return []
    // LocalStorage fallback
    let local = this.getLocalRecords()
    if (filter?.jobSiteId) local = local.filter((r) => r.jobSiteId === filter.jobSiteId)
    if (filter?.workerId) local = local.filter((r) => r.workerId === filter.workerId)
    if (filter?.date) local = local.filter((r) => r.date === filter.date)
    if (filter?.month) local = local.filter((r) => r.date.startsWith(filter.month!))

    return local.sort((a, b) => b.date.localeCompare(a.date))
  }

  async markBulkAttendance(
    records: Omit<WorkerAttendanceRecord, "id" | "createdAt">[], strict = false
  ): Promise<{ success: boolean; count: number }> {
    const local = strict ? [] : this.getLocalRecords()
    const updated = [...local]
    const toInsertSupabase: any[] = []

    for (const rec of records) {
      const existingIdx = updated.findIndex((r) => r.workerId === rec.workerId && r.date === rec.date)
      const recordId = existingIdx >= 0 ? updated[existingIdx].id : `att-${rec.workerId}-${rec.date}`
      const fullRecord: WorkerAttendanceRecord = {
        ...rec,
        id: recordId,
        createdAt: new Date().toISOString(),
      }

      if (existingIdx >= 0) {
        updated[existingIdx] = fullRecord
      } else {
        updated.unshift(fullRecord)
      }

      toInsertSupabase.push({
        id: fullRecord.id,
        worker_id: fullRecord.workerId,
        worker_name: fullRecord.workerName,
        job_site_id: fullRecord.jobSiteId,
        job_site_name: fullRecord.jobSiteName,
        date: fullRecord.date,
        status: fullRecord.status,
        check_in_time: fullRecord.checkInTime || null,
        check_out_time: fullRecord.checkOutTime || null,
        notes: fullRecord.notes || null,
        marked_by: fullRecord.markedBy,
        company_name: fullRecord.companyName,
      })
    }

    if (strict) {
      const { error } = await supabase.from("worker_attendance").upsert(toInsertSupabase)
      if (error) throw error
      return {success:true, count:records.length}
    }
    this.saveLocalRecords(updated)

    if (isSupabaseConfigured) {
      try {
        await supabase.from("worker_attendance").upsert(toInsertSupabase)
      } catch (err) {
        console.warn("[AttendanceService] Supabase write failed, stored locally:", err)
      }
    }

    return { success: true, count: records.length }
  }

  async updateSingleAttendance(record: WorkerAttendanceRecord): Promise<boolean> {
    const local = this.getLocalRecords()
    const idx = local.findIndex((r) => r.id === record.id || (r.workerId === record.workerId && r.date === record.date))
    if (idx >= 0) {
      local[idx] = record
    } else {
      local.unshift(record)
    }
    this.saveLocalRecords(local)

    if (isSupabaseConfigured) {
      try {
        await supabase.from("worker_attendance").upsert({
          id: record.id,
          worker_id: record.workerId,
          worker_name: record.workerName,
          job_site_id: record.jobSiteId,
          job_site_name: record.jobSiteName,
          date: record.date,
          status: record.status,
          check_in_time: record.checkInTime || null,
          check_out_time: record.checkOutTime || null,
          notes: record.notes || null,
          marked_by: record.markedBy,
          company_name: record.companyName,
        })
      } catch (err) {
        console.warn("[AttendanceService] Supabase update fallback:", err)
      }
    }

    return true
  }
}

export const attendanceService = new AttendanceService()

