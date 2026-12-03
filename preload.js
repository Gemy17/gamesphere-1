const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gs', {
  isDesktop: true,
  version: () => ipcRenderer.invoke('app:version'),
  getUpdate: () => ipcRenderer.invoke('update:get'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.send('update:install'),
  quit: () => ipcRenderer.send('app:quit'),
  onUpdate: cb => ipcRenderer.on('update', (_e, state) => cb(state)),
  setZoom: f => ipcRenderer.send('app:zoom', f),
  msstore: id => ipcRenderer.invoke('ms:open', id),
  save: {
    load: () => ipcRenderer.sendSync('save:load'),
    write: json => ipcRenderer.sendSync('save:write', json)
  },
  gd: {
    profile: p => ipcRenderer.send('gd:profile', p),
    experiences: () => ipcRenderer.invoke('gd:list'),
    openFolder: () => ipcRenderer.invoke('gd:open')
  },
  apps: {
    scan: force => ipcRenderer.invoke('apps:scan', force),
    launch: key => ipcRenderer.invoke('apps:launch', key)
  },
  web: {
    open: id => ipcRenderer.invoke('web:open', id),
    onClosed: cb => ipcRenderer.on('media:closed', () => cb())
  },
  steam: {
    status: () => ipcRenderer.invoke('steam:status'),
    prices: ids => ipcRenderer.invoke('steam:prices', ids),
    assets: ids => ipcRenderer.invoke('steam:assets', ids),
    details: id => ipcRenderer.invoke('steam:details', id),
    search: term => ipcRenderer.invoke('steam:search', term),
    open: (kind, id) => ipcRenderer.invoke('steam:open', kind, id),
    onChange: cb => ipcRenderer.on('steam', (_e, s) => cb(s))
  }
});
