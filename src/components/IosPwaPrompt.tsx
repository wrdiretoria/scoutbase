'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './IosPwaPrompt.module.css'

type InstallPrompt = Event & { prompt(): Promise<unknown> }
const dismissalKey = 'meucraque:install-dismissed'

export default function PwaInstallBanner() {
  const [isIos, setIsIos] = useState(false)
  const [browser, setBrowser] = useState('outro navegador')
  const [standalone, setStandalone] = useState(true)
  const [dismissed, setDismissed] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const appleNavigator = navigator as Navigator & { standalone?: boolean }
    const syncDisplayMode = () => {
      const installed = displayMode.matches || appleNavigator.standalone === true
      setStandalone(installed)
      if (installed) dialog.current?.close()
    }
    syncDisplayMode()
    const ua = navigator.userAgent
    setIsIos(/iPhone|iPad|iPod/i.test(ua)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    setBrowser(/Instagram/i.test(ua) ? 'Instagram'
      : /WhatsApp/i.test(ua) ? 'WhatsApp'
      : /FBAN|FBAV/i.test(ua) ? 'Facebook'
      : /CriOS/i.test(ua) ? 'Chrome'
      : /FxiOS/i.test(ua) ? 'Firefox'
      : /EdgiOS/i.test(ua) ? 'Edge'
      : /Version\/.*Safari/i.test(ua) ? 'Safari' : 'outro navegador')
    try { setDismissed(sessionStorage.getItem(dismissalKey) === '1') } catch { /* Optional storage. */ }
    function onInstallPrompt(event: Event) {
      event.preventDefault()
      setInstallPrompt(event as InstallPrompt)
    }
    function onInstalled() {
      setDismissed(true)
      setInstallPrompt(null)
      dialog.current?.close()
    }
    displayMode.addEventListener('change', syncDisplayMode)
    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      displayMode.removeEventListener('change', syncDisplayMode)
      window.removeEventListener('beforeinstallprompt', onInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  function dismiss() {
    setDismissed(true)
    try { sessionStorage.setItem(dismissalKey, '1') } catch { /* Optional storage. */ }
  }
  async function install() {
    if (isIos) { dialog.current?.showModal(); return }
    if (!installPrompt) return
    const prompt = installPrompt
    setInstallPrompt(null)
    try { await prompt.prompt() } catch { setInstallPrompt(prompt) }
  }
  if (standalone || dismissed || (!isIos && !installPrompt)) return null

  return <>
    <aside aria-label="Instalar MeuCraque" className={styles.banner}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={40} height={40} className={styles.icon}/>
      <div className={styles.copy}><strong>Seu futebol sempre com você</strong><p>Tenha o MeuCraque na tela inicial.</p></div>
      <button type="button" className={styles.install} onClick={() => void install()}
        aria-haspopup={isIos ? 'dialog' : undefined}>Instalar MeuCraque</button>
      <button type="button" onClick={dismiss} className={styles.close} aria-label="Fechar banner de instalação">×</button>
    </aside>
    {isIos && <dialog ref={dialog} className={styles.dialog} aria-labelledby="ios-install-title"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className={styles.heading}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className={styles.icon}/>
        <button type="button" className={styles.close} aria-label="Fechar instruções" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <h2 id="ios-install-title">MeuCraque na sua tela inicial</h2>
      <p className={styles.intro}>No iPhone, instale pelo Safari em três passos.</p>
      <ol className={styles.steps}>
        <li><span className={styles.number}>1</span><div><strong>Abra no Safari</strong><p>{browser === 'Safari'
          ? 'Você já está no Safari. Continue para o próximo passo.'
          : `Você está no ${browser}. Abra o Safari e acesse o mesmo endereço deste site.`}</p></div></li>
        <li><span className={styles.number}>2</span><div><strong>Toque em Compartilhar <span aria-hidden="true">↥</span></strong><p>Procure o quadrado com seta para cima. Ele pode estar dentro do menu de mais opções.</p></div></li>
        <li><span className={styles.number}>3</span><div><strong>Adicionar à Tela de Início</strong><p>Role as opções e selecione essa ação. Se aparecer “Abrir como App da Web”, deixe ativado e toque em Adicionar.</p></div></li>
      </ol>
      <p className={styles.hint}>Não encontrou a opção? Procure em Editar Ações no menu Compartilhar.</p>
      <button type="button" className={styles.done} onClick={() => dialog.current?.close()}>Entendi</button>
    </dialog>}
  </>
}
