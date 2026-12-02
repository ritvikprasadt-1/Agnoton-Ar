import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: kids }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">
              {kids}
            </a>
          ),
          pre: ({ children: kids }) => <pre>{kids}</pre>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
