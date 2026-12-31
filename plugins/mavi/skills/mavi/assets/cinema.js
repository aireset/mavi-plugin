// Um palco por página. A loja continua utilizável sem o script ou as fotos.
;(() => {
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)')
  let atual,
    quadro,
    versao = 0

  function desenhar() {
    quadro = 0
    if (!atual) return
    const { cena, partes, final } = atual
    const caixa = cena.getBoundingClientRect()
    const passo = -caixa.top / Math.max(1, caixa.height - cena.firstElementChild.offsetHeight)
    const tempo = Math.max(0, Math.min(1, passo)) * (partes.length + 1.45)
    const fim = Math.min(1, Math.max(0, tempo - partes.length))
    final.style.opacity = fim
    partes.forEach((parte, i) => {
      const t = Math.min(1, Math.max(0, tempo - i + 0.18))
      parte.style.opacity = Math.min(1, t * 3) * (1 - fim)
      parte.style.transform = 'translateY(' + -52 * (1 - t) ** 3 + '%)'
      parte.lastElementChild.style.opacity = i === Math.floor(tempo) ? 1 : 0
    })
  }
  function mover() {
    if (atual && !quadro) quadro = requestAnimationFrame(desenhar)
  }
  async function montar() {
    const id = ++versao
    atual?.cena.classList.remove('og-ativa')
    atual = null
    const cena = document.querySelector('.og-cinema')
    if (!cena || reduzir.matches || innerHeight < 460) return
    const partes = [...cena.querySelectorAll('li')]
    const final = cena.querySelector('.og-final')
    if (!partes.length || !final) return
    try {
      await Promise.all([...cena.querySelectorAll('img')].map((img) => img.decode()))
    } catch {
      return
    }
    if (id !== versao || !cena.isConnected) return
    atual = { cena, partes, final }
    cena.classList.add('og-ativa')
    mover()
  }
  document.addEventListener('tema:pagina', montar)
  reduzir.addEventListener('change', montar)
  matchMedia('(min-height: 460px)').addEventListener('change', montar)
  window.addEventListener('scroll', mover, { passive: true })
  window.addEventListener('resize', mover)
  montar()
})()
