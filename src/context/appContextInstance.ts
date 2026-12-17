import { createContext } from "react"
import type { AppContextType } from "./AppContext"

// Keep the same context when Fast Refresh replaces the provider component.
export const AppContext = createContext<AppContextType | null>(null)
