import { Wallet, TrendingUp, ShieldLock, CheckCircle2, AlertCircle, LoaderCircle } from 'lucide-react';

import api from './services/api';
import { useEffect, useState } from 'react';

function App() {
  const [apiStatus, setApiStatus] = useState('checking');
  const [apiMessage, setApiMessage] = useState('Checking connection...')

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await api.get(`/health`)

        setApiStatus('connected')
        setApiMessage(response.data.message)
      } catch (error) {
        console.error('Backend connection failed:', error)

        setApiStatus('error')
        setApiMessage('Unable to connect to backend')
      }
    }

    checkBackend()
  }, [])

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl text-center">

        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-900 text-teal-400 shadow-xl">
          <Wallet size={40} />
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Money<span className="text-teal-500">Mate</span>
        </h1>

        <p className="mt-4 text-lg to-slate-500">
          Know your money. Control your spending. Build your future.
        </p>

        <div className="mt-8 flex justify-center">
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm">

            {apiStatus === 'checking' && (
              <LoaderCircle size={17} className="animate-spin text-blue-500" />
            )}

            {apiStatus === 'connected' && (
              <CheckCircle2 size={17} className="text-green-500" />
            )}

            {apiStatus === 'error' && (
              <AlertCircle size={17} className="text-red-500" />
            )}

            <span className="text-sm font-medium text-slate-600">
              {apiMessage}
            </span>

          </div>
        </div>

        <div className="mt-18 grid gap-4 sm:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm">
            <TrendingUp className="mb-3 text-teal-500" size={28} />
            <h2 className="font-semibold text-slate-900">
              Smart Financial Tracking
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Track your income, expenses and savings.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm">
            <ShieldLock className="mb-3 text-teal-500" size={28} />
            <h2 className="font-semibold to-slate-900">
              Your Money, Your Control
            </h2>
            <p className="mt-2 text-sm to-slate-500">
              Organise your finances in one place.
            </p>
          </div>

        </div>

        <p className="mt-10 text-sm text-slate-400">
          MoneyMate · Version 1.0
        </p>

      </div>
    </main>
  )
}

export default App