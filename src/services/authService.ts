import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { UserRole } from "@/types"

export interface UserProfile {
  id: string
  email: string
  fullName: string
  companyName: string
  companyId?: string | null
  role: UserRole
  phone?: string
  status?: string
  assignedJobsites?: string[]
  toolboxPreferredDay?: string | null
}

export const authService = {
  async getCurrentSession() {
    if (!isSupabaseConfigured) return null
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      if (error) throw error
      return session
    } catch (err) {
      console.error("[authService] Failed to get session:", err)
      return null
    }
  },

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    if (!isSupabaseConfigured) return null
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (error) {
        console.warn("[authService] Profile fetch warning:", error.message)
        return null
      }

      return {
        id: data.id,
        email: data.email,
        fullName: data.full_name || "",
        companyName: data.company_name || "",
        companyId: data.company_id || null,
        role: (data.role as UserRole) || "foreman",
        phone: data.phone || "",
        status: (data.status || "active"),
        assignedJobsites: data.assigned_jobsites || [],
        toolboxPreferredDay: data.toolbox_preferred_day || null,
      }
    } catch (err) {
      console.error("[authService] Error fetching profile:", err)
      return null
    }
  },

  async signIn(email: string, password: string) {
    if (!isSupabaseConfigured) {
      return { data: { user: null, session: null }, error: new Error("Supabase is not configured") as any }
    }
    const res = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return res
  },

  async signUp(params: {
    email: string
    password: string
    fullName: string
    companyName: string
    role: UserRole
    phone?: string
  }) {
    if (!isSupabaseConfigured) {
      return { data: { user: null, session: null }, error: new Error("Supabase is not configured") as any }
    }
    const res = await supabase.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          company_name: params.companyName,
          role: params.role,
          phone: params.phone || "",
        },
      },
    })

    if (res.error) {
      console.error("[authService] SignUp error:", res.error)
      return res
    }

    // Direct fail-safe profile insertion
    if (res.data?.user) {
      try {
        // await supabase.from("profiles").upsert({
        //   id: res.data.user.id,
        //   email: params.email,
        //   full_name: params.fullName,
        //   company_name: params.companyName,
        //   role: params.role,
        //   phone: params.phone || "",
        // })
        const { error: profileError } = await supabase
  .from("profiles")
  .upsert({
    id: res.data.user.id,
    email: params.email,
    full_name: params.fullName,
    company_name: params.companyName,
    role: params.role,
    phone: params.phone || "",
  })

if (profileError) {
  console.error("[authService] Profile creation failed:", profileError.message)
}
      } catch (err) {
        console.warn("[authService] Direct profile insert note:", err)
      }
    }

    return res
  },

  async saveToolboxDay(userId: string, day: string): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const session = await authService.getCurrentSession()
      if (session?.user.id !== userId) return false
      const { data, error } = await supabase.from("profiles")
        .update({ toolbox_preferred_day: day })
        .eq("id", userId)
        .select("toolbox_preferred_day")
        .single()
      if (error) console.warn("[authService] Toolbox day update failed", error.message)
      return !error && data?.toolbox_preferred_day === day
    } catch {
      return false
    }
  },
  async updateProfile(
    userId: string,
    data: { fullName?: string; companyName?: string; phone?: string; toolboxPreferredDay?: string }
  ): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const updateData: any = { updated_at: new Date().toISOString() }
      if (data.fullName !== undefined) updateData.full_name = data.fullName
      if (data.companyName !== undefined) updateData.company_name = data.companyName
      if (data.phone !== undefined) updateData.phone = data.phone
      if (data.toolboxPreferredDay !== undefined) updateData.toolbox_preferred_day = data.toolboxPreferredDay

      const { error } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", userId)

      if (error) {
        console.error("[authService] updateProfile error:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[authService] updateProfile unexpected error:", err)
      return false
    }
  },

  async signOut() {
    if (!isSupabaseConfigured) return
    await supabase.auth.signOut()
  },

    async resetPassword(email: string) {
    if (!isSupabaseConfigured) {
      return { data: null, error: new Error("Supabase is not configured") as any }
    }
    const res = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    return res
  },

  async updatePassword(newPassword: string) {
    if (!isSupabaseConfigured) {
      return { data: null, error: new Error("Supabase is not configured") as any }
    }
    const res = await supabase.auth.updateUser({ password: newPassword })
    return res
  },
};
