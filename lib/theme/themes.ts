export interface Theme {
  name: string
  nodeFill: string
  nodeStroke: string
  nodeText: string
  edgeStroke: string
  edgeText: string
  subgraphFill: string
  subgraphStroke: string
  subgraphText: string
  background: string
  selectionColor: string
}

// Matches Mermaid's built-in "default" theme exactly
export const lightTheme: Theme = {
  name: 'light',
  nodeFill: '#ececff',
  nodeStroke: '#9370db',
  nodeText: '#131300',
  edgeStroke: '#333333',
  edgeText: '#333333',
  subgraphFill: 'rgba(238,238,255,0.5)',
  subgraphStroke: '#9370db',
  subgraphText: '#333333',
  background: '#ffffff',
  selectionColor: '#2563eb',
}

// Matches Mermaid's built-in "dark" theme exactly
export const darkTheme: Theme = {
  name: 'dark',
  nodeFill: '#1f2020',
  nodeStroke: '#ccc',
  nodeText: '#ccc',
  edgeStroke: '#ccc',
  edgeText: '#ccc',
  subgraphFill: '#1f1f1f',
  subgraphStroke: '#555',
  subgraphText: '#ccc',
  background: '#1f2020',
  selectionColor: '#58a6ff',
}
