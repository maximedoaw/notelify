"use client"

import * as React from 'react'
import { LexicalComposer } from '@lexical/react/LexicalComposer'
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin'
import { ContentEditable } from '@lexical/react/LexicalContentEditable'
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin'
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $generateHtmlFromNodes } from '@lexical/html'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import { ListItemNode, ListNode } from '@lexical/list'
// CodeNode optional; avoid requiring @lexical/code if not installed
import { LinkNode } from '@lexical/link'
import { FORMAT_TEXT_COMMAND, FORMAT_ELEMENT_COMMAND, UNDO_COMMAND, REDO_COMMAND } from 'lexical'

type Props = {
  value?: string
  onChange?: (html: string) => void
  placeholder?: string
}

function Toolbar() {
  const [editor] = useLexicalComposerContext()

  return (
    <div className="flex gap-2 mb-2">
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')} className="px-2 py-1 border rounded">B</button>
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')} className="px-2 py-1 border rounded">I</button>
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')} className="px-2 py-1 border rounded">U</button>
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'bullet' as any) } className="px-2 py-1 border rounded">• List</button>
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'number' as any) } className="px-2 py-1 border rounded">1. List</button>
      <button type="button" onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, 'h1' as any)} className="px-2 py-1 border rounded">H1</button>
      <button type="button" onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)} className="px-2 py-1 border rounded">↺</button>
      <button type="button" onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)} className="px-2 py-1 border rounded">↻</button>
    </div>
  )
}

export function LexicalEditor({ value, onChange, placeholder = 'Écrire...' }: Props) {
  const initialConfig = {
    namespace: 'NotelifyEditor',
    onError(error: Error) {
      console.error('Lexical error', error)
    },
    nodes: [HeadingNode, ListNode, ListItemNode, QuoteNode, LinkNode],
  }

  return (
    <div className="lexical-editor border rounded-md p-2 bg-white">
      <LexicalComposer initialConfig={initialConfig}>
        <Toolbar />
        <div className="min-h-[120px]">
          <RichTextPlugin
            contentEditable={<ContentEditable className="outline-none p-1 min-h-[100px]" />}
            placeholder={<div className="text-stone-400">{placeholder}</div>}
            ErrorBoundary={({ children }: any) => <>{children}</> as any}
          />
          <HistoryPlugin />
          <OnChangePlugin onChange={(editorState, editor) => {
            try {
              // use the editor instance to export HTML inside an update/read to ensure node state is current
              editor.getEditorState().read(() => {
                try {
                  const html = $generateHtmlFromNodes(editor)
                  onChange?.(html)
                } catch (exportErr) {
                  // export to HTML can fail in SSR-like contexts; ignore
                }
              })
            } catch (e) {
              // ignore general errors
            }
          }} />
        </div>
      </LexicalComposer>
    </div>
  )
}

export default LexicalEditor
