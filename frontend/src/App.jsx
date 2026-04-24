import React, { useCallback, useMemo, useState } from 'react'
import {
  addEdge,
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react'
import {
  Boxes,
  CloudDownload,
  Database,
  Download,
  GitBranch,
  Globe2,
  HardDrive,
  Layers3,
  Loader,
  Plus,
  Server,
  Shuffle,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import '@xyflow/react/dist/style.css'
import './App.css'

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
    label: 'Redis',
    image: 'redis:7-alpine',
    port: 6379,
    icon: Zap,
    color: '#dc2626',
  },
  {
    type: 'queue',
    label: 'RabbitMQ',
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
    position: { x: 120, y: 120 },
    data: { ...componentTypes[0], serviceName: 'web' },
  },
  {
    id: 'api-1',
    type: 'infraNode',
    position: { x: 410, y: 120 },
    data: { ...componentTypes[1], serviceName: 'api' },
  },
  {
    id: 'database-1',
    type: 'infraNode',
    position: { x: 700, y: 120 },
    data: { ...componentTypes[2], serviceName: 'db' },
  },
]

const initialEdges = [
  { id: 'web-api', source: 'web-1', target: 'api-1', animated: true },
  { id: 'api-db', source: 'api-1', target: 'database-1', animated: true },
]

function InfraNode({ data }) {
  const Icon = data.icon || Boxes

  return (
    <div className="infra-node" style={{ '--node-color': data.color }}>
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

  const hasDatabase = nodes.some((node) => node.data.type === 'database')
  const hasStorage = nodes.some((node) => node.data.type === 'storage')
  const volumes = [
    hasDatabase ? '  db_data:' : null,
    hasStorage ? '  storage_data:' : null,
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
            - containerPort: ${node.data.port || 80}
---
apiVersion: v1
kind: Service
metadata:
  name: ${app}
spec:
  selector:
    app: ${app}
  ports:
    - port: ${node.data.port || 80}
      targetPort: ${node.data.port || 80}
`
    })
    .join('---\n')
}

function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [format, setFormat] = useState('docker')
  const [generatedCode, setGeneratedCode] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  const nodeTypes = useMemo(() => ({ infraNode: InfraNode }), [])

  const onConnect = useCallback(
    (connection) =>
      setEdges((currentEdges) =>
        addEdge({ ...connection, animated: true }, currentEdges),
      ),
    [setEdges],
  )

  const addComponent = (component) => {
    const count =
      nodes.filter((node) => node.data.type === component.type).length + 1

    setNodes((currentNodes) => [
      ...currentNodes,
      {
        id: `${component.type}-${Date.now()}`,
        type: 'infraNode',
        position: {
          x: 120 + (currentNodes.length % 3) * 260,
          y: 110 + Math.floor(currentNodes.length / 3) * 150,
        },
        data: {
          ...component,
          serviceName: serviceNameFor(component.type, count),
        },
      },
    ])
  }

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

    const extension = format === 'docker' ? 'docker-compose.yml' : 'k8s.yaml'
    const blob = new Blob([generatedCode], { type: 'text/yaml' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = extension
    link.click()
    URL.revokeObjectURL(url)
  }

  const resetDiagram = () => {
    setNodes(initialNodes)
    setEdges(initialEdges)
    setGeneratedCode('')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <GitBranch size={22} />
          </div>
          <div>
            <h1>InfraSketch</h1>
            <p>Visual infrastructure designer</p>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="format-toggle" aria-label="Output format">
            <button
              className={format === 'docker' ? 'active' : ''}
              type="button"
              onClick={() => setFormat('docker')}
            >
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
          <button className="primary-button" type="button" onClick={generateCode}>
            {isGenerating ? <Loader size={18} className="spin" /> : <Sparkles size={18} />}
            Generate
          </button>
          <button
            className="icon-button"
            type="button"
            onClick={downloadCode}
            disabled={!generatedCode}
            title="Download code"
          >
            <Download size={18} />
          </button>
        </div>
      </header>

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
                  key={component.type}
                  type="button"
                  onClick={() => addComponent(component)}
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
        </aside>

        <section className="canvas-panel">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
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
          <pre className="editor-frame">
            <code>
              {generatedCode ||
                '# Add components, connect them, then click Generate.'}
            </code>
          </pre>
        </aside>
      </section>
    </main>
  )
}

export default App
