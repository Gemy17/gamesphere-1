const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gdb', {
  isDesktop: true,
  version: () => ipcRenderer.invoke('app:version'),
  setTitle: t => ipcRenderer.send('app:title', t),
  open: kind => ipcRenderer.invoke('file:open', kind),
  read: p => ipcRenderer.invoke('file:read', p),
  save: opts => ipcRenderer.invoke('file:save', opts),
  publish: json => ipcRenderer.invoke('gd:publish', json),
  unpublish: id => ipcRenderer.invoke('gd:unpublish', id),
  published: () => ipcRenderer.invoke('gd:published'),
  profile: () => ipcRenderer.invoke('gd:profile'),
  openFolder: () => ipcRenderer.invoke('gd:folder')
});
