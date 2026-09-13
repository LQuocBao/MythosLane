'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import 'suneditor/dist/css/suneditor.min.css';

const SunEditor = dynamic(() => import('suneditor-react'), {
  ssr: false,
  loading: () => (
    <div className="h-80 w-full bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-xs text-slate-400 font-medium animate-pulse">
      Loading Advanced Story Editor...
    </div>
  ),
});

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write or paste your story content here...',
  minHeight = '380px',
}) => {
  return (
    <div className="rich-text-editor-container rounded-haven-md overflow-hidden border border-haven-border shadow-haven-xs bg-white">
      <SunEditor
        defaultValue={value}
        onChange={onChange}
        placeholder={placeholder}
        setDefaultStyle="font-family: inherit; font-size: 15px; color: #0f172a; line-height: 1.75;"
        setOptions={{
          minHeight: minHeight,
          height: 'auto',
          resizingBar: true,
          showPathLabel: true,
          buttonList: [
            ['undo', 'redo'],
            ['font', 'fontSize', 'formatBlock'],
            ['paragraphStyle', 'blockquote'],
            ['bold', 'underline', 'italic', 'strike', 'subscript', 'superscript'],
            ['fontColor', 'hiliteColor', 'textStyle'],
            ['removeFormat'],
            ['outdent', 'indent'],
            ['align', 'horizontalRule', 'list', 'lineHeight'],
            ['table', 'link', 'image', 'video'],
            ['fullScreen', 'showBlocks', 'codeView'],
            ['preview', 'print'],
          ],
        }}
      />
    </div>
  );
};
