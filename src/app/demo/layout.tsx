import type { Metadata } from 'next'
export const metadata: Metadata = { title:'MeuCraque — Demonstração', robots:{index:false,follow:false} }
export default function DemoLayout({children}:{children:React.ReactNode}) { return children }
