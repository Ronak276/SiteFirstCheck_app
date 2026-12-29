// Temporary: moves data saved under the old key names, including forms that are
// not synced yet. Delete this file and its import about 30 days after release.
try {
  Object.keys(localStorage)
    .filter((key) => key.startsWith("rrm:") || key.startsWith("rrm_"))
    .forEach((oldKey) => {
      const newKey = "sfc" + oldKey.slice(3)
      const value = localStorage.getItem(oldKey)
      if (value === null || localStorage.getItem(newKey) !== null) return
      localStorage.setItem(newKey, value)
      localStorage.removeItem(oldKey)
    })
} catch {
  // Storage may be disabled or full. The old data stays where it is.
}

export {}
