import { BrowserWindow, ipcMain } from 'electron'

/**
 * Avertissements à montrer au joueur (fichier de progression restauré, sauvegarde impossible…).
 * Gardés en mémoire : l'interface les relit à son démarrage, elle peut arriver après l'événement.
 */
const list: string[] = []

export function addWarning(message: string): void {
  if (!list.includes(message)) list.push(message)
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('app:warning', message)
}

export function initWarnings(): void {
  ipcMain.handle('app:warnings', () => [...list])
}
