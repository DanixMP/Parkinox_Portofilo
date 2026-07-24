import * as THREE from 'three/webgpu'

const text = `
███╗   ███╗ █████╗ ██╗  ██╗██████╗ ██╗
████╗ ████║██╔══██╗██║  ██║██╔══██╗██║
██╔████╔██║███████║██║  ██║██║  ██║██║
██║╚██╔╝██║██╔══██║██║  ██║██║  ██║██║
██║ ╚═╝ ██║██║  ██║╚█████╔╝██████╔╝██║
╚═╝     ╚═╝╚═╝  ╚═╝ ╚════╝ ╚═════╝ ╚═╝
                                                                       
██████╗  ██████╗ ██████╗ ████████╗███████╗ ██████╗ ██╗     ██╗ ██████╗ 
██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝██╔═══██╗██║     ██║██╔═══██╗
██████╔╝██║   ██║██████╔╝   ██║   █████╗  ██║   ██║██║     ██║██║   ██║
██╔═══╝ ██║   ██║██╔══██╗   ██║   ██╔══╝  ██║   ██║██║     ██║██║   ██║
██║     ╚██████╔╝██║  ██║   ██║   ██║     ╚██████╔╝███████╗██║╚██████╔╝
╚═╝      ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝      ╚═════╝ ╚══════╝╚═╝ ╚═════╝ 

╔═ Intro ═══════════════╗
║ Thank you for visiting my portfolio, you sneaky developer!
║ Software Developer · Machine Learning
╚═══════════════════════╝

╔═ Socials ═══════════════╗
║ Mail      ⇒ Mahdipur97@gmail.com
║ GitHub    ⇒ https://github.com/DanixMP
║ Instagram ⇒ https://www.instagram.com/f.m.pourghaffar
║ LinkedIn  ⇒ https://www.linkedin.com/in/mahdi-pourghaffar-97331336a
║ Telegram  ⇒ https://t.me/MPHXQ
║ Spotify   ⇒ https://open.spotify.com/user/znpis2b483goggds7ynhmhi1w
╚═══════════════════════╝

╔═ Projects ═════════════╗
║ terminal-bio ⇒ Unix terminal portfolio
║ AgentWire    ⇒ Multi-agent LLM message bus
║ Dayly        ⇒ One-sec diary inspired app (Dart)
║ Parinox      ⇒ Python project
║ Parking      ⇒ Python project
║ Yolda        ⇒ Dart project
╚═══════════════════════╝

╔═ Debug ═══════════════╗
║ You can access the debug mode by adding #debug at the end of the URL and reloading.
║ Press [V] to toggle the free camera.
╚═══════════════════════╝

╔═ Three.js ════════════╗
║ Three.js release: ${THREE.REVISION}
║ https://threejs.org/
╚═══════════════════════╝

╔═ Credits ═════════════╗
║ Based on Bruno Simon's folio-2025 (MIT)
║ https://github.com/brunosimon/folio-2025
╚═══════════════════════╝
`
let finalText = ''
let finalStyles = []
const stylesSet = {
    letter: 'color: #ffffff; font: 400 1em monospace;',
    pipe: 'color: #D66FFF; font: 400 1em monospace;',
}
let currentStyle = null
for(let i = 0; i < text.length; i++)
{
    const char = text[i]

    const style = char.match(/[╔║═╗╚╝╔╝]/) ? 'pipe' : 'letter'
    if(style !== currentStyle)
    {
        currentStyle = style
        finalText += '%c'

        finalStyles.push(stylesSet[currentStyle])
    }
    finalText += char
}

export default [finalText, ...finalStyles]
