import { createClient } from '@supabase/supabase-js'

// Página de diagnóstico TEMPORÁRIA: apague depois que o site estiver funcionando.
export const dynamic = 'force-dynamic'

export default async function StatusPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const out: string[] = []

  out.push(`URL definida: ${url ? 'sim' : 'NÃO'}`)
  if (url) out.push(`URL: começa com ${JSON.stringify(url.slice(0, 22))} e termina com ${JSON.stringify(url.slice(-14))} (tamanho ${url.length})`)
  out.push(`Chave definida: ${key ? 'sim' : 'NÃO'}`)
  if (key) out.push(`Chave: começa com ${JSON.stringify(key.slice(0, 15))} e termina com ${JSON.stringify(key.slice(-3))} (tamanho ${key.length})`)

  if (url && key) {
    try {
      const res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/categories?select=name&limit=3`, {
        headers: { apikey: key },
        cache: 'no-store',
      })
      out.push(`Teste direto: status HTTP ${res.status}`)
      out.push(`Resposta: ${(await res.text()).slice(0, 400)}`)
    } catch (e) {
      out.push(`Teste direto falhou: ${String(e)}`)
    }

    const supabase = createClient(url, key, { auth: { persistSession: false } })
    for (const table of ['categories', 'products', 'products_with_stats']) {
      const { data, error } = await supabase.from(table).select('*').limit(1)
      out.push(
        `Biblioteca, tabela ${table}: ${error ? 'ERRO ' + JSON.stringify(error) : 'ok, ' + (data?.length ?? 0) + ' linha(s)'}`,
      )
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-4">Diagnóstico da conexão</h1>
      <pre className="whitespace-pre-wrap break-words text-xs bg-white border border-slate-200 rounded-lg p-4 leading-relaxed">
        {out.join('\n\n')}
      </pre>
    </div>
  )
}
