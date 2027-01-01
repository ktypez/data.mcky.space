import { mount } from 'svelte'
// Brand tokens first (copied verbatim from Portal src/styles/mcky-brand.css),
// then the Ledger's own extensions on top of those roles.
import './mcky-brand.css'
import './app.css'
import App from './App.svelte'

const target = document.getElementById('app')
if (!target) throw new Error('#app missing')

export default mount(App, { target })
