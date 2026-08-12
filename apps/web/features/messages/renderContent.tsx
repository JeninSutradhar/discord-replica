import type { ReactNode } from "react";

const TOKEN_RE =
  /(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|`[^`]+`|@everyone|@here|@[A-Za-z0-9_.-]{2,32}|https?:\/\/\S+)/g;

function renderInline(part: string, key: number): ReactNode {
  if (part.startsWith("http")) {
    return (
      <a key={key} href={part} className="text-dc-link hover:underline">
        {part}
      </a>
    );
  }
  if (part === "@everyone" || part === "@here" || part.startsWith("@")) {
    return (
      <span
        key={key}
        className="rounded-[3px] bg-dc-mention px-0.5 font-medium text-[#dee0fc] hover:bg-[#5865f2] hover:text-white"
      >
        {part}
      </span>
    );
  }
  if (part.startsWith("**") && part.endsWith("**")) {
    return <strong key={key}>{part.slice(2, -2)}</strong>;
  }
  if (part.startsWith("~~") && part.endsWith("~~")) {
    return <s key={key}>{part.slice(2, -2)}</s>;
  }
  if (part.startsWith("`") && part.endsWith("`")) {
    return (
      <code
        key={key}
        className="rounded-[3px] bg-[#1e1f22] px-1 py-0.5 text-[85%] text-[#f2f3f5]"
      >
        {part.slice(1, -1)}
      </code>
    );
  }
  if (part.startsWith("*") && part.endsWith("*")) {
    return <em key={key}>{part.slice(1, -1)}</em>;
  }
  return <span key={key}>{part}</span>;
}

export function renderMessageContent(text: string, hideUrls?: Set<string>) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(TOKEN_RE).filter((part) => {
      if (!part) return false;
      if (hideUrls && part.startsWith("http") && hideUrls.has(part.replace(/[),.;!?]+$/, ""))) {
        return false;
      }
      return true;
    });
    if (!parts.length) return null;
    return (
      <p
        key={i}
        className="min-h-[1.375rem] text-[16px] leading-[1.375rem] whitespace-pre-wrap text-dc-normal"
      >
        {parts.map((part, j) => renderInline(part, j))}
      </p>
    );
  });
}

/** Detect @everyone / @here for message flags. */
export function contentMentionsEveryone(content: string): boolean {
  return /(?:^|\s)@(?:everyone|here)(?:\s|$)/.test(content);
}
