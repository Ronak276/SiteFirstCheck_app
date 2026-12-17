# React + TypeScript + Vite + shadcn/ui

This is a template for a new Vite project with React, TypeScript, and shadcn/ui.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `src/components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button"
```

## Customer COI request email

Set `VITE_COI_REQUEST_INBOX` in the project-root `.env` file to choose the inbox that receives customer COI requests:

```env
VITE_COI_REQUEST_INBOX=your-test-email@example.com
```

Replace the value with the client's inbox when ready for production, then restart the Vite server. If this variable is unset, requests use the configured broker inbox. Only the configured inbox receives the request email; certificate holder and CC addresses are retained as request details and are not emailed.
