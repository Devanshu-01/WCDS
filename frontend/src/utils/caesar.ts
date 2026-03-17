export function decodeCaesar(encoded: string, shift: number): string {
  return encoded.split('').map((char) => {
    if (char >= 'A' && char <= 'Z') return String.fromCharCode(((char.charCodeAt(0) - 65 - shift + 26) % 26) + 65)
    if (char >= 'a' && char <= 'z') return String.fromCharCode(((char.charCodeAt(0) - 97 - shift + 26) % 26) + 97)
    return char
  }).join('')
}
export function encodeCaesar(text: string, shift: number): string { return decodeCaesar(text, -shift) }
