export default function SetupNotice() {
  return (
    <div className="max-w-2xl mx-auto my-16 px-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
        <h2 className="text-xl font-bold mb-2">Falta conectar o banco de dados</h2>
        <p className="text-sm leading-relaxed">
          O site está rodando, mas ainda não está ligado ao Supabase. Siga o passo a passo do arquivo{' '}
          <code className="font-mono">LEIA-ME.md</code> (criar o projeto no Supabase, rodar os dois arquivos da pasta{' '}
          <code className="font-mono">supabase</code> e preencher o arquivo <code className="font-mono">.env.local</code>
          ). Depois reinicie o site.
        </p>
      </div>
    </div>
  )
}
