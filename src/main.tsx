import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './styles.css'

const root=document.getElementById('root')
if(!root) throw new Error('Root element #root was not found.')

try {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <ErrorBoundary><App/></ErrorBoundary>
    </React.StrictMode>
  )
  root.dataset.appMounted='true'
} catch(error) {
  const message=error instanceof Error ? error.message : String(error)
  console.error('Application bootstrap failed:',error)
  root.dataset.appMounted='false'
  root.textContent=''
  const panel=document.createElement('main')
  panel.className='fatal-error'
  const heading=document.createElement('h1')
  heading.textContent='시뮬레이터 초기화 실패'
  const detail=document.createElement('pre')
  detail.textContent=message
  const button=document.createElement('button')
  button.textContent='다시 불러오기'
  button.onclick=()=>window.location.reload()
  panel.append(heading,detail,button)
  root.append(panel)
}
