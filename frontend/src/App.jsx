import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addEdge,
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react'
import MonacoEditor from '@monaco-editor/react'
import {
  Boxes,
  Braces,
  Check,
  ChevronLeft,
  CloudDownload,
  Copy,
  Database,
  Download,
  GitBranch,
  Globe2,
  HardDrive,
  Layers3,
  Loader,
  LogOut,
  Plus,
  Save,
  Server,
  Shuffle,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import '@xyflow/react/dist/style.css'
import './App.css'

const STORAGE_KEY = 'infrasketch-diagrams'

const componentTypes = [
  {
    type: 'web',
    label: 'Web App',
    image: 'node:20-alpine',
    port: 3000,
    icon: Globe2,
    color: '#2563eb',
  },
  {
    type: 'api',
    label: 'API Server',
    image: 'python:3.12-slim',
    port: 8000,
    icon: Server,
    color: '#0891b2',
  },
  {
    type: 'database',
    label: 'Postgres',
    image: 'postgres:16-alpine',
    port: 5432,
    icon: Database,
    color: '#16a34a',
  },
  {
    type: 'cache',
    label: 'Redis Cache',
    image: 'redis:7-alpine',
    port: 6379,
    icon: Zap,
    color: '#dc2626',
  },
  {
    type: 'queue',
    label: 'RabbitMQ Queue',
    image: 'rabbitmq:3-management-alpine',
    port: 5672,
    icon: Shuffle,
    color: '#ea580c',
  },
  {
    type: 'storage',
    label: 'Object Storage',
    image: 'minio/minio:latest',
    port: 9000,
    icon: HardDrive,
    color: '#7c3aed',
  },
]

const initialNodes = [
  {
    id: 'web-1',
    type: 'infraNode',
    position: { x: 80, y: 120 },
    data: { ...componentTypes[0], serviceName: 'web' },
  },
  {
    id: 'api-1',
    type: 'infraNode',
    position: { x: 360, y: 120 },
    data: { ...componentTypes[1], serviceName: 'api' },
  },
  {
    id: 'database-1',
    type: 'infraNode',
    position: { x: 640, y: 120 },
    data: { ...componentTypes[2], serviceName: 'db' },
  },
]

const initialEdges = [
  { id: 'web-api', source: 'web-1', target: 'api-1', animated: true },
  { id: 'api-db', source: 'api-1', target: 'database-1', animated: true },
]

const starterDiagrams = [
  {
    id: 'starter-api-stack',
    name: 'API Stack',
    format: 'docker',
    nodes: initialNodes,
    edges: initialEdges,
    generatedCode: '',
    updatedAt: new Date().toISOString(),
  },
]

function reviveNode(node) {
  const component = componentTypes.find((item) => item.type === node.data?.type)

  return {
    ...node,
    data: {
      ...component,
      ...node.data,
      icon: component?.icon,
      color: component?.color || node.data?.color,
    },
  }
}

function reviveDiagram(diagram) {
  return {
    ...diagram,
    nodes: diagram.nodes.map(reviveNode),
  }
}

function normalizeDiagrams(value) {
  const diagrams = Array.isArray(value) && value.length ? value : starterDiagrams
  return diagrams.map(reviveDiagram)
}

function loadDiagrams() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
    return normalizeDiagrams(saved)
  } catch {
    return starterDiagrams
  }
}

function saveDiagrams(diagrams) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(diagrams))
}

function readRoute() {
  const [, route = 'login', routeId] = window.location.pathname.split('/')
  return { name: route || 'login', id: routeId }
}

function pushRoute(path) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new Event('popstate'))
}

function InfraNode({ data, selected }) {
  const Icon = data.icon || Boxes

  return (
    <div className={`infra-node ${selected ? 'selected' : ''}`} style={{ '--node-color': data.color }}>
      <Handle type="target" position={Position.Left} />
      <div className="node-icon">
        <Icon size={18} strokeWidth={2.4} />
      </div>
      <div>
        <strong>{data.label}</strong>
        <span>{data.image}</span>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}

function serviceNameFor(type, count) {
  const names = {
    web: 'web',
    api: 'api',
    database: 'db',
    cache: 'cache',
    queue: 'queue',
    storage: 'storage',
  }

  return count === 1 ? names[type] : `${names[type]}-${count}`
}

function generateDockerCompose(nodes, edges) {
  const services = nodes.map((node) => {
    const dependsOn = edges
      .filter((edge) => edge.source === node.id)
      .map((edge) => nodes.find((item) => item.id === edge.target)?.data.serviceName)
      .filter(Boolean)

    const lines = [
      `  ${node.data.serviceName}:`,
      `    image: ${node.data.image}`,
      '    restart: unless-stopped',
    ]

    if (node.data.port) {
      lines.push('    ports:', `      - "${node.data.port}:${node.data.port}"`)
    }

    if (node.data.type === 'database') {
      lines.push(
        '    environment:',
        '      POSTGRES_DB: app',
        '      POSTGRES_USER: app',
        '      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-change-me}',
        '    volumes:',
        '      - db_data:/var/lib/postgresql/data',
      )
    }

    if (node.data.type === 'storage') {
      lines.push(
        '    command: server /data --console-address ":9001"',
        '    volumes:',
        '      - storage_data:/data',
      )
    }

    if (dependsOn.length) {
      lines.push('    depends_on:')
      dependsOn.forEach((service) => lines.push(`      - ${service}`))
    }

    return lines.join('\n')
  })

  const volumes = [
    nodes.some((node) => node.data.type === 'database') ? '  db_data:' : null,
    nodes.some((node) => node.data.type === 'storage') ? '  storage_data:' : null,
  ].filter(Boolean)

  return [
    'services:',
    services.join('\n\n'),
    volumes.length ? `\nvolumes:\n${volumes.join('\n')}` : '',
  ].join('\n')
}

function generateKubernetes(nodes) {
  return nodes
    .map((node) => {
      const app = node.data.serviceName
      const port = node.data.port || 80

      return `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${app}
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ${app}
  template:
    metadata:
      labels:
        app: ${app}
    spec:
      containers:
        - name: ${app}
          image: ${node.data.image}
          ports:
            - containerPort: ${port}
---
apiVersion: v1
kind: Service
metadata:
  name: ${app}
spec:
  selector:
    app: ${app}
  ports:
    - port: ${port}
      targetPort: ${port}
`
    })
    .join('---\n')
}

function LoginView({ onLogin }) {
  const [mode, setMode] = useState('login')

  return (
    <main className="auth-screen">
      <section className="auth-visual">
        <div className="brand lockup">
          <div className="brand-mark">
            <GitBranch size={24} />
          </div>
          <div>
            <h1>InfraSketch</h1>
            <p>Visual infrastructure designer</p>
          </div>
        </div>
        <div className="auth-diagram" aria-hidden="true">
          <div className="diagram-pill web">Web</div>
          <div className="diagram-line" />
          <div className="diagram-pill api">API</div>
          <div className="diagram-line" />
          <div className="diagram-pill data">DB</div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div>
            <h2>{mode === 'login' ? 'Welcome back' : 'Create workspace'}</h2>
            <p>Open your diagrams and continue shaping deployable infrastructure.</p>
          </div>

          <label>
            Email
            <input type="email" defaultValue="demo@infrasketch.dev" />
          </label>
          <label>
            Password
            <input type="password" defaultValue="password" />
          </label>

          <button className="primary-button wide" type="button" onClick={onLogin}>
            <Check size={18} />
            {mode === 'login' ? 'Log in' : 'Sign up'}
          </button>

          <button
            className="text-button"
            type="button"
            onClick={() => setMode((current) => (current === 'login' ? 'signup' : 'login'))}
          >
            {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Log in'}
          </button>
        </div>
      </section>
    </main>
  )
}

function DashboardView({ diagrams, onCreate, onDelete, onDuplicate, onOpen, onLogout }) {
  return (
    <main className="page-shell">
      <AppHeader activeView="dashboard" onLogout={onLogout} />

      <section className="dashboard">
        <div className="dashboard-title">
          <div>
            <h2>Diagrams</h2>
            <p>Saved locally for the demo until Supabase is connected.</p>
          </div>
          <button className="primary-button" type="button" onClick={onCreate}>
            <Plus size={18} />
            New diagram
          </button>
        </div>

        <div className="diagram-grid">
          {diagrams.map((diagram) => (
            <article className="diagram-card" key={diagram.id}>
              <div className="diagram-preview">
                <span>{diagram.nodes.length} nodes</span>
                <span>{diagram.edges.length} links</span>
              </div>
              <div className="diagram-card-body">
                <h3>{diagram.name}</h3>
                <p>{diagram.format === 'docker' ? 'Docker Compose' : 'Kubernetes'} output</p>
              </div>
              <div className="card-actions">
                <button className="secondary-button" type="button" onClick={() => onOpen(diagram.id)}>
                  Open
                </button>
                <button className="icon-button" type="button" onClick={() => onDuplicate(diagram.id)} title="Duplicate">
                  <Copy size={17} />
                </button>
                <button className="icon-button" type="button" onClick={() => onDelete(diagram.id)} title="Delete">
                  <Trash2 size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function AppHeader({ activeView, onBack, onLogout }) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <GitBranch size={22} />
        </div>
        <div>
          <h1>InfraSketch</h1>
          <p>{activeView === 'editor' ? 'Editor' : 'Visual infrastructure designer'}</p>
        </div>
      </div>

      <div className="topbar-actions">
        {onBack ? (
          <button className="secondary-button" type="button" onClick={onBack}>
            <ChevronLeft size={18} />
            Dashboard
          </button>
        ) : null}
        <button className="icon-button" type="button" onClick={onLogout} title="Log out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}

function EditorRoute(props) {
  return (
    <ReactFlowProvider>
      <EditorView {...props} />
    </ReactFlowProvider>
  )
}

function EditorView({ diagram, onBack, onLogout, onSave }) {
  const [name, setName] = useState(diagram.name)
  const [nodes, setNodes, onNodesChange] = useNodesState(diagram.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(diagram.edges)
  const [format, setFormat] = useState(diagram.format)
  const [generatedCode, setGeneratedCode] = useState(diagram.generatedCode || '')
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState(null)
  const { screenToFlowPosition } = useReactFlow()

  const nodeTypes = useMemo(() => ({ infraNode: InfraNode }), [])
  const selectedNode = nodes.find((node) => node.id === selectedNodeId)

  useEffect(() => {
    setName(diagram.name)
    setNodes(diagram.nodes)
    setEdges(diagram.edges)
    setFormat(diagram.format)
    setGeneratedCode(diagram.generatedCode || '')
    setSelectedNodeId(null)
  }, [diagram, setEdges, setNodes])

  const addComponent = useCallback(
    (component, position) => {
      const count =
        nodes.filter((node) => node.data.type === component.type).length + 1

      setNodes((currentNodes) => [
        ...currentNodes,
        {
          id: `${component.type}-${Date.now()}`,
          type: 'infraNode',
          position:
            position || {
              x: 120 + (currentNodes.length % 3) * 260,
              y: 110 + Math.floor(currentNodes.length / 3) * 150,
            },
          data: {
            ...component,
            serviceName: serviceNameFor(component.type, count),
          },
        },
      ])
    },
    [nodes, setNodes],
  )

  const onConnect = useCallback(
    (connection) =>
      setEdges((currentEdges) =>
        addEdge({ ...connection, animated: true }, currentEdges),
      ),
    [setEdges],
  )

  const onDrop = useCallback(
    (event) => {
      event.preventDefault()
      const component = componentTypes.find(
        (item) => item.type === event.dataTransfer.getData('application/infrasketch'),
      )

      if (!component) return
      addComponent(component, screenToFlowPosition({ x: event.clientX, y: event.clientY }))
    },
    [addComponent, screenToFlowPosition],
  )

  const generateCode = () => {
    setIsGenerating(true)

    window.setTimeout(() => {
      const code =
        format === 'docker'
          ? generateDockerCompose(nodes, edges)
          : generateKubernetes(nodes)

      setGeneratedCode(code)
      setIsGenerating(false)
    }, 350)
  }

  const downloadCode = () => {
    if (!generatedCode) return

    const filename = format === 'docker' ? 'docker-compose.yml' : 'k8s.yaml'
    const blob = new Blob([generatedCode], { type: 'text/yaml' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const saveCurrentDiagram = () => {
    onSave({
      ...diagram,
      name,
      nodes,
      edges,
      format,
      generatedCode,
      updatedAt: new Date().toISOString(),
    })
  }

  const updateSelectedNode = (field, value) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === selectedNodeId
          ? { ...node, data: { ...node.data, [field]: field === 'port' ? Number(value) : value } }
          : node,
      ),
    )
  }

  const resetDiagram = () => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    setGeneratedCode('')
    setSelectedNodeId(null)
  }

  return (
    <main className="page-shell">
      <AppHeader activeView="editor" onBack={onBack} onLogout={onLogout} />

      <section className="editor-toolbar">
        <input
          aria-label="Diagram name"
          className="title-input"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="format-toggle" aria-label="Output format">
          <button className={format === 'docker' ? 'active' : ''} type="button" onClick={() => setFormat('docker')}>
            Docker
          </button>
          <button
            className={format === 'kubernetes' ? 'active' : ''}
            type="button"
            onClick={() => setFormat('kubernetes')}
          >
            Kubernetes
          </button>
        </div>
        <button className="icon-button" type="button" onClick={resetDiagram} title="Reset diagram">
          <Trash2 size={18} />
        </button>
        <button className="secondary-button" type="button" onClick={saveCurrentDiagram}>
          <Save size={18} />
          Save
        </button>
        <button className="primary-button" type="button" onClick={generateCode}>
          {isGenerating ? <Loader size={18} className="spin" /> : <Sparkles size={18} />}
          Generate
        </button>
        <button className="icon-button" type="button" onClick={downloadCode} disabled={!generatedCode} title="Download">
          <Download size={18} />
        </button>
      </section>

      <section className="workspace">
        <aside className="palette">
          <div className="panel-heading">
            <Layers3 size={18} />
            <span>Components</span>
          </div>
          <div className="component-list">
            {componentTypes.map((component) => {
              const Icon = component.icon

              return (
                <button
                  className="component-button"
                  draggable
                  key={component.type}
                  type="button"
                  onClick={() => addComponent(component)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('application/infrasketch', component.type)
                    event.dataTransfer.effectAllowed = 'move'
                  }}
                >
                  <span className="component-icon" style={{ color: component.color }}>
                    <Icon size={18} />
                  </span>
                  <span>{component.label}</span>
                  <Plus size={16} />
                </button>
              )
            })}
          </div>

          <div className="inspector">
            <div className="panel-heading">
              <Braces size={18} />
              <span>Config</span>
            </div>
            {selectedNode ? (
              <div className="form-stack">
                <label>
                  Label
                  <input value={selectedNode.data.label} onChange={(event) => updateSelectedNode('label', event.target.value)} />
                </label>
                <label>
                  Service name
                  <input
                    value={selectedNode.data.serviceName}
                    onChange={(event) => updateSelectedNode('serviceName', event.target.value)}
                  />
                </label>
                <label>
                  Image
                  <input value={selectedNode.data.image} onChange={(event) => updateSelectedNode('image', event.target.value)} />
                </label>
                <label>
                  Port
                  <input
                    min="1"
                    type="number"
                    value={selectedNode.data.port}
                    onChange={(event) => updateSelectedNode('port', event.target.value)}
                  />
                </label>
              </div>
            ) : (
              <p className="muted">Select a node to edit its generated service details.</p>
            )}
          </div>
        </aside>

        <section className="canvas-panel" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
          >
            <Background gap={18} size={1.2} />
            <Controls />
            <MiniMap pannable zoomable />
          </ReactFlow>
        </section>

        <aside className="code-panel">
          <div className="panel-heading">
            <CloudDownload size={18} />
            <span>Generated YAML</span>
          </div>
          <div className="editor-frame">
            <MonacoEditor
              language="yaml"
              theme="vs-dark"
              value={generatedCode || '# Add components, connect them, then click Generate.'}
              options={{
                fontSize: 13,
                minimap: { enabled: false },
                readOnly: true,
                scrollBeyondLastLine: false,
                wordWrap: 'on',
              }}
            />
          </div>
        </aside>
      </section>
    </main>
  )
}

function App() {
  const [isAuthed, setIsAuthed] = useState(false)
  const [route, setRoute] = useState(readRoute)
  const [activeDiagramId, setActiveDiagramId] = useState('starter-api-stack')
  const [diagrams, setDiagrams] = useState(loadDiagrams)

  useEffect(() => {
    const syncRoute = () => setRoute(readRoute())

    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  useEffect(() => {
    if (!isAuthed && route.name !== 'login') {
      pushRoute('/login')
    }

    if (isAuthed && route.name === 'login') {
      pushRoute('/dashboard')
    }
  }, [isAuthed, route.name])

  useEffect(() => {
    if (route.name === 'editor' && route.id) {
      setActiveDiagramId(route.id)
    }
  }, [route])

  useEffect(() => {
    saveDiagrams(diagrams)
  }, [diagrams])

  const activeDiagram = diagrams.find((diagram) => diagram.id === activeDiagramId) || diagrams[0]

  const createDiagram = () => {
    const diagram = {
      id: `diagram-${Date.now()}`,
      name: 'Untitled Diagram',
      format: 'docker',
      nodes: [],
      edges: [],
      generatedCode: '',
      updatedAt: new Date().toISOString(),
    }

    setDiagrams((current) => [diagram, ...current])
    setActiveDiagramId(diagram.id)
    pushRoute(`/editor/${diagram.id}`)
  }

  const deleteDiagram = (diagramId) => {
    setDiagrams((current) => normalizeDiagrams(current.filter((diagram) => diagram.id !== diagramId)))
  }

  const duplicateDiagram = (diagramId) => {
    const diagram = diagrams.find((item) => item.id === diagramId)
    if (!diagram) return

    const copy = {
      ...diagram,
      id: `diagram-${Date.now()}`,
      name: `${diagram.name} Copy`,
      updatedAt: new Date().toISOString(),
    }

    setDiagrams((current) => [copy, ...current])
  }

  const saveDiagram = (updatedDiagram) => {
    setDiagrams((current) =>
      current.map((diagram) => (diagram.id === updatedDiagram.id ? updatedDiagram : diagram)),
    )
  }

  if (!isAuthed) {
    return <LoginView onLogin={() => setIsAuthed(true)} />
  }

  if (route.name === 'editor' && activeDiagram) {
    return (
      <EditorRoute
        diagram={activeDiagram}
        onBack={() => pushRoute('/dashboard')}
        onLogout={() => setIsAuthed(false)}
        onSave={saveDiagram}
      />
    )
  }

  return (
    <DashboardView
      diagrams={diagrams}
      onCreate={createDiagram}
      onDelete={deleteDiagram}
      onDuplicate={duplicateDiagram}
      onOpen={(diagramId) => {
        setActiveDiagramId(diagramId)
        pushRoute(`/editor/${diagramId}`)
      }}
      onLogout={() => setIsAuthed(false)}
    />
  )
}

export default App
