# Konda Nagendar’s Cybersecurity Portfolio

An interactive portfolio built with React, TypeScript, Vite, GSAP and Three.js. It includes a WebGL workstation, a responsive black hole loader, security experience, certifications and contact information.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To build and preview the production site:

```sh
npm run build
npm run preview
```

## Phone and tablet motion

The avatar can follow device orientation on supported browsers. On iOS, tap **Enable gyro** if prompted and grant motion permission. Orientation sensors require a secure context such as HTTPS. For local LAN testing, use a certificate trusted by your device and covering your computer’s LAN IP.

For example, with your own mkcert CA on macOS

```sh
brew install mkcert
mkcert -install
mkdir -p .certs
mkcert -cert-file .certs/lan.pem -key-file .certs/lan-key.pem 192.168.1.3
DEV_HTTPS_CERT=.certs/lan.pem DEV_HTTPS_KEY=.certs/lan-key.pem npm run dev:https
```

Replace the IP with your computer’s address. Never share private keys or the CA private key.

## Credits and licensing

The portfolio is based on work by **Moncy Yohannan** at [Portfolio-Website](https://github.com/MoncyDev/Portfolio-Website). The original license and its restrictions are retained in [LICENSE](LICENSE). The avatar and personal media are included for this portfolio’s operation and are not licensed for reuse.
