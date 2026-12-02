import { TonConnectButton, useTonWallet } from '@tonconnect/ui-react'
import './App.css'

function App() {
  const wallet = useTonWallet()
  const chain = wallet?.account.chain
  const network = chain === '-239' ? 'Mainnet' : chain === '-3' ? 'Testnet' : 'Unknown'

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="RFOF home">
          RFOF <span>TON Connect</span>
        </a>
        <TonConnectButton />
      </header>

      <section className="hero">
        <p className="eyebrow">TON · React · TON Connect</p>
        <h1>Connect a TON wallet</h1>
        <p className="intro">
          A small, documented starter for connecting a wallet. It only displays
          the connection status and public wallet address; it does not request
          signatures or send transactions.
        </p>
        <div className="connection-card" aria-live="polite">
          <h2>{wallet ? 'Wallet connected' : 'No wallet connected'}</h2>
          {wallet ? (
            <dl>
              <div>
                <dt>Network</dt>
                <dd>{network}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd className="address">{wallet.account.address}</dd>
              </div>
              <div>
                <dt>Wallet app</dt>
                <dd>{wallet.device.appName}</dd>
              </div>
            </dl>
          ) : (
            <p>Use the Connect Wallet button to choose a TON wallet.</p>
          )}
        </div>
      </section>

      <footer>
        <a href="https://docs.ton.org/applications/ton-connect/get-started">
          TON Connect documentation
        </a>
        <span>Test before connecting wallets that hold valuable assets.</span>
      </footer>
    </main>
  )
}

export default App
