import React from "react";

// Formatting delimiters are stored as WhatsApp text, never HTML.
export function parts(text) {
  const runs = [];
  function parse(segment, styles) {
    const pattern = /(\*([^*\n]+)\*|_([^_\n]+)_)/g;
    let start = 0;
    for (const match of segment.matchAll(pattern)) {
      if (match.index > start) runs.push({styles,text:segment.slice(start,match.index)});
      const tag = match[2] === undefined ? "em" : "strong";
      parse(match[2] ?? match[3], [...styles,tag]);
      start = match.index + match[0].length;
    }
    if (start < segment.length) runs.push({styles,text:segment.slice(start)});
  }
  parse(String(text ?? ""),[]);
  return runs;
}

export default function RichMessage({children}) {
  return <span style={{whiteSpace:"pre-wrap"}}>{parts(children).map(({styles,text},i) =>
    <React.Fragment key={i}>{styles.reduceRight((body,Tag)=><Tag>{body}</Tag>,text)}</React.Fragment>)}</span>;
}
