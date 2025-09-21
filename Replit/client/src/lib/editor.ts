export function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

export function getSelectedText(): string {
  const selection = window.getSelection();
  return selection ? selection.toString().trim() : "";
}

export function insertTextAtCursor(text: string, element: HTMLElement): void {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const textNode = document.createTextNode(text);
    range.deleteContents();
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.setEndAfter(textNode);
    selection.removeAllRanges();
    selection.addRange(range);
  } else {
    element.innerHTML += text;
  }
}

export function formatSelection(command: string): void {
  document.execCommand(command, false);
}

export function createList(ordered: boolean = false): void {
  document.execCommand(ordered ? "insertOrderedList" : "insertUnorderedList", false);
}
