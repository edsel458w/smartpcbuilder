import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
  type Rect,
} from "@xyflow/react";
import { Maximize, Minus, Plus } from "lucide-react";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import "./flow.css";

const PAN = 60;
/** Di bawah skala ini teks node sulit dibaca dan areanya kurang dari 24 px. */
const READABLE_ZOOM = 0.75;
const PADDING = 0.02;
const LABELS = {
  "node.a11yDescription.default":
    "Tekan Enter atau Spasi untuk melihat detail.",
  "node.a11yDescription.keyboardDisabled":
    "Tekan Enter atau Spasi untuk melihat detail.",
};

interface FlowCanvasProps {
  label: string;
  nodes: Node[];
  edges: Edge[];
  nodeTypes: NodeTypes;
  edgeTypes?: EdgeTypes;
  /** Area yang dituju "sesuaikan tampilan"; tetap agar tampilan tidak berpindah saat replay. */
  bounds: Rect;
  onSelectNode: (id: string) => void;
  onSelectEdge?: (id: string) => void;
  onClear: () => void;
}

/** React Flow hanya menggambar: node tidak bisa digeser, disambung, atau dihapus. */
export function FlowCanvas(props: FlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

function Canvas({
  label,
  nodes,
  edges,
  nodeTypes,
  edgeTypes,
  bounds,
  onSelectNode,
  onSelectEdge,
  onClear,
}: FlowCanvasProps) {
  const flow = useReactFlow();
  const canvas = useRef<HTMLDivElement>(null);
  const fit = () => void flow.fitBounds(bounds, { padding: PADDING });
  /** Layar sempit mulai dari sisi kiri pada ukuran terbaca; sisanya dijangkau dengan menggeser. */
  const start = () => {
    const { clientWidth = 0, clientHeight = 0 } = canvas.current ?? {};
    if (clientWidth >= 640) return fit();
    void flow.setViewport({
      x: 8 - bounds.x * READABLE_ZOOM,
      y: clientHeight / 2 - (bounds.y + bounds.height / 2) * READABLE_ZOOM,
      zoom: READABLE_ZOOM,
    });
  };

  const panByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = {
      ArrowLeft: [PAN, 0],
      ArrowRight: [-PAN, 0],
      ArrowUp: [0, PAN],
      ArrowDown: [0, -PAN],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const { x, y, zoom } = flow.getViewport();
    void flow.setViewport({
      x: x + (step[0] ?? 0),
      y: y + (step[1] ?? 0),
      zoom,
    });
  };

  return (
    <div
      role="group"
      aria-label={`${label}. Tombol panah menggeser tampilan.`}
      tabIndex={0}
      onKeyDown={panByKey}
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      <div ref={canvas} className="h-90 lg:h-130">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onInit={start}
          onNodesChange={(changes) => {
            // Pilihan lewat klik maupun keyboard sama-sama tiba sebagai perubahan "select".
            for (const change of changes)
              if (change.type === "select" && change.selected)
                onSelectNode(change.id);
          }}
          onEdgeClick={(_, edge) => onSelectEdge?.(edge.id)}
          onPaneClick={onClear}
          ariaLabelConfig={LABELS}
          minZoom={0.2}
          maxZoom={2}
          nodesDraggable={false}
          nodesConnectable={false}
          // Edge dijangkau lewat tampilan tabel; puluhan perhentian Tab di sini menyulitkan.
          edgesFocusable={false}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          selectionKeyCode={null}
          // Garis yang disorot tetap di belakang node.
          zIndexMode="manual"
          zoomOnScroll={false}
          preventScrolling={false}
        />
      </div>
      <div className="flex items-center border-t border-border">
        <ViewButton label="Perbesar" onClick={() => void flow.zoomIn()}>
          <Plus aria-hidden className="size-5" />
        </ViewButton>
        <ViewButton label="Perkecil" onClick={() => void flow.zoomOut()}>
          <Minus aria-hidden className="size-5" />
        </ViewButton>
        <ViewButton label="Sesuaikan tampilan" onClick={fit}>
          <Maximize aria-hidden className="size-5" />
        </ViewButton>
        <p className="px-3 text-caption text-text-secondary">
          Seret untuk menggeser
        </p>
      </div>
    </div>
  );
}

function ViewButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-input hover:bg-surface-muted"
    >
      {children}
    </button>
  );
}
