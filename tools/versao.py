"""Atualiza o ?v= dos arquivos CSS/JS nas páginas, para o navegador baixar a versão nova.
Rode depois de mudar qualquer arquivo em assets/:  python3 tools/versao.py"""
import pathlib, re, time
raiz = pathlib.Path(__file__).resolve().parent.parent
v = time.strftime("%Y%m%d%H%M")
for html in raiz.glob("*.html"):
    s = html.read_text(encoding="utf-8")
    n = re.sub(r'(assets/[\w/.-]+\.(?:js|css))(\?v=\w+)?"', rf'\1?v={v}"', s)
    if n != s:
        html.write_text(n, encoding="utf-8")
print("versão", v)
# O servidor de pagamento usa os mesmos preços: regenera o catálogo dele
import subprocess
subprocess.run(["node", str(raiz / "tools" / "gerar_catalogo.mjs")], check=False)
