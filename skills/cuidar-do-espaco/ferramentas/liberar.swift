// Tira do Mac a cópia local de arquivos que já estão no Google Drive (eles continuam na nuvem e voltam ao abrir).
// O macOS recusa os que ainda não terminaram de subir: esses aparecem como "erro" e ficam para depois.
import Foundation
for caminho in CommandLine.arguments.dropFirst() {
  do { try FileManager.default.evictUbiquitousItem(at: URL(fileURLWithPath: caminho)); print("ok\t\(caminho)") }
  catch { print("erro\t\(caminho)\t\(error.localizedDescription)") }
}
