import { useEffect, useState } from 'react';
import { GraphVisualization } from './GraphVisualization';

const api = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

interface Cluster {
  cluster_id: string;
  name: string;
  theme: string;
  keywords: string[];
  size: number;
  papers_count: number;
  confidence: number;
  paper_titles?: string[];
}

interface GraphNode {
  id: string;
  label: string;
  cluster_id?: string;
}

interface GraphEdge {
  source: string;
  target: string;
  weight: number;
  co_occurrence_count?: number;
}

interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

interface GraphStatistics {
  node_count: number;
  edge_count: number;
  density: number;
  average_degree: number;
}

interface ReportStatus {
  clusters_generated: boolean;
  clusters_count: number;
  connectivity_graphs_generated: boolean;
  connections_count: number;
  knowledge_graph_generated: boolean;
  knowledge_graph_count: number;
}

export function Reports() {
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [selectedCluster, setSelectedCluster] = useState<string | null>(null);
  const [clusterGraph, setClusterGraph] = useState<Graph | null>(null);
  const [graphStats, setGraphStats] = useState<GraphStatistics | null>(null);
  const [knowledgeGraph, setKnowledgeGraph] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'clusters' | 'graphs' | 'knowledge'>('overview');
  const [keywordLimit, setKeywordLimit] = useState(50);

  // Fetch current status
  const fetchStatus = async () => {
    try {
      const response = await fetch(`${api}/api/reports/status`);
      const data = await response.json();
      setStatus(data.status);
    } catch (error) {
      console.error('Error fetching status:', error);
    }
  };

  // Fetch all clusters
  const fetchClusters = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${api}/api/reports/clusters`);
      const data = await response.json();
      setClusters(data.clusters || []);
    } catch (error) {
      console.error('Error fetching clusters:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch cluster graph
  const fetchClusterGraph = async (clusterId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`${api}/api/reports/clusters/${clusterId}`);
      const data = await response.json();
      
      if (data.success) {
        setClusterGraph(data.graph);
        setGraphStats(data.statistics);
      }
    } catch (error) {
      console.error('Error fetching cluster graph:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch knowledge graph
  const fetchKnowledgeGraph = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${api}/api/reports/knowledge-graph`);
      const data = await response.json();
      
      if (data.success) {
        setKnowledgeGraph(data.graph);
      }
    } catch (error) {
      console.error('Error fetching knowledge graph:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate all reports
  const generateAllReports = async () => {
    try {
      setGenerating(true);
      const response = await fetch(`${api}/api/reports/generate-all?numberOfClusters=10&keywordLimit=${keywordLimit}`, {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('Reports generated successfully!');
        // Add a small delay to ensure data is persisted
        setTimeout(async () => {
          await fetchStatus();
          await fetchClusters();
          await fetchKnowledgeGraph();
        }, 1000);
      } else {
        alert('Error generating reports: ' + data.message);
      }
    } catch (error) {
      console.error('Error generating reports:', error);
      alert('Error generating reports');
    } finally {
      setGenerating(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 py-12 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <div>
              <h1 className="text-5xl font-bold mb-3">
                <span className="bg-gradient-to-r from-pink-600 to-yellow-500 bg-clip-text text-transparent">Research Reports</span>
              </h1>
              <p className="text-lg text-gray-600">Thematic clustering, connectivity analysis, and knowledge graphs</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <label className="text-sm font-semibold text-gray-700">Keywords to analyze:</label>
                <select
                  value={keywordLimit}
                  onChange={(e) => setKeywordLimit(parseInt(e.target.value))}
                  disabled={generating}
                  className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg font-medium text-gray-900 focus:outline-none focus:border-pink-500 transition-colors disabled:opacity-50"
                >
                  <option value={20}>First 20</option>
                  <option value={50}>First 50</option>
                  <option value={100}>First 100</option>
                  <option value={200}>First 200</option>
                  <option value={500}>First 500</option>
                  <option value={999999}>All Keywords</option>
                </select>
              </div>
              <button
                onClick={generateAllReports}
                disabled={generating}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg font-semibold transition-all duration-300 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? '⏳ Generating...' : '🚀 Generate All Reports'}
              </button>
            </div>
          </div>
        </div>

        {/* Status Overview */}
        {status && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-6 hover:shadow-lg transition-shadow">
              <div className="text-sm font-semibold text-gray-600 mb-2">🎯 Clusters</div>
              <div className="text-3xl font-bold text-blue-600 mb-2">{status.clusters_count}</div>
              <div className={`text-sm font-semibold ${status.clusters_generated ? 'text-green-600' : 'text-gray-400'}`}>
                {status.clusters_generated ? '✓ Generated' : '○ Not generated'}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-6 hover:shadow-lg transition-shadow">
              <div className="text-sm font-semibold text-gray-600 mb-2">🔗 Connections</div>
              <div className="text-3xl font-bold text-green-600 mb-2">{status.connections_count}</div>
              <div className={`text-sm font-semibold ${status.connectivity_graphs_generated ? 'text-green-600' : 'text-gray-400'}`}>
                {status.connectivity_graphs_generated ? '✓ Generated' : '○ Not generated'}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-6 hover:shadow-lg transition-shadow">
              <div className="text-sm font-semibold text-gray-600 mb-2">🧠 Knowledge Graph</div>
              <div className="text-3xl font-bold text-purple-600 mb-2">{status.knowledge_graph_count}</div>
              <div className={`text-sm font-semibold ${status.knowledge_graph_generated ? 'text-green-600' : 'text-gray-400'}`}>
                {status.knowledge_graph_generated ? '✓ Generated' : '○ Not generated'}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-6 hover:shadow-lg transition-shadow">
              <div className="text-sm font-semibold text-gray-600 mb-2">⚙️ Pipeline</div>
              <div className={`text-3xl font-bold mb-2 ${status.clusters_generated && status.connectivity_graphs_generated && status.knowledge_graph_generated ? 'text-green-600' : 'text-amber-500'}`}>
                {status.clusters_generated && status.connectivity_graphs_generated && status.knowledge_graph_generated ? '✓ Complete' : '⟳ Pending'}
              </div>
              <div className="text-sm font-semibold text-gray-400">All stages</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b-2 border-gray-200 mb-8 flex-wrap">
          {(['overview', 'clusters', 'graphs', 'knowledge'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                if (tab === 'clusters' && clusters.length === 0) fetchClusters();
                if (tab === 'knowledge' && !knowledgeGraph) fetchKnowledgeGraph();
              }}
              className={`px-6 py-3 font-semibold transition-all duration-300 border-b-2 ${
                activeTab === tab
                  ? 'text-blue-600 border-b-blue-600'
                  : 'text-gray-500 border-b-transparent hover:text-gray-700'
              }`}
            >
              {tab === 'overview' && '📊 Overview'}
              {tab === 'clusters' && '🎯 Thematic Clusters'}
              {tab === 'graphs' && '🔗 Connectivity Graphs'}
              {tab === 'knowledge' && '🧠 Knowledge Graph'}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-sm p-8">
          {activeTab === 'overview' && (
            <OverviewTab status={status} />
          )}

          {activeTab === 'clusters' && (
            <ClustersTab
              clusters={clusters}
              loading={loading}
              onFetchClusters={fetchClusters}
              onSelectCluster={(id) => {
                setSelectedCluster(id);
                fetchClusterGraph(id);
              }}
              selectedCluster={selectedCluster}
              clusterGraph={clusterGraph}
              graphStats={graphStats}
            />
          )}

          {activeTab === 'graphs' && (
            <GraphsTab
              clusters={clusters}
              selectedCluster={selectedCluster}
              onSelectCluster={(id) => {
                setSelectedCluster(id);
                fetchClusterGraph(id);
              }}
              clusterGraph={clusterGraph}
              graphStats={graphStats}
              loading={loading}
              onFetchClusters={fetchClusters}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeGraphTab
              graph={knowledgeGraph}
              loading={loading}
              onRefresh={fetchKnowledgeGraph}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ status }: { status: ReportStatus | null }) {
  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">🎯 Report Generation Pipeline</h2>

      <div className="space-y-8">
        {/* Stage 1: Clustering */}
        <div className="flex gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-lg text-white ${status?.clusters_generated ? 'bg-green-500' : 'bg-gray-400'}`}>
            1
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Thematic Clustering</h3>
            <p className="text-gray-600 text-sm mb-3">Groups keywords thematically using K-means clustering algorithm</p>
            <div className={`text-sm font-semibold ${status?.clusters_generated ? 'text-green-600' : 'text-gray-400'}`}>
              {status?.clusters_generated ? `✓ ${status.clusters_count} clusters generated` : '○ Not yet generated'}
            </div>
          </div>
        </div>

        {/* Stage 2: Connectivity Graphs */}
        <div className="flex gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-lg text-white ${status?.connectivity_graphs_generated ? 'bg-green-500' : 'bg-gray-400'}`}>
            2
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Connectivity Graphs</h3>
            <p className="text-gray-600 text-sm mb-3">Analyzes co-occurrence patterns between keywords within each cluster</p>
            <div className={`text-sm font-semibold ${status?.connectivity_graphs_generated ? 'text-green-600' : 'text-gray-400'}`}>
              {status?.connectivity_graphs_generated ? `✓ ${status.connections_count} connections detected` : '○ Not yet generated'}
            </div>
          </div>
        </div>

        {/* Stage 3: Knowledge Graph */}
        <div className="flex gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-lg text-white ${status?.knowledge_graph_generated ? 'bg-green-500' : 'bg-gray-400'}`}>
            3
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Unified Knowledge Graph</h3>
            <p className="text-gray-600 text-sm mb-3">Merges all cluster graphs into comprehensive network with graph algorithms</p>
            <div className={`text-sm font-semibold ${status?.knowledge_graph_generated ? 'text-green-600' : 'text-gray-400'}`}>
              {status?.knowledge_graph_generated ? '✓ Knowledge graph generated' : '○ Not yet generated'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClustersTab({
  clusters,
  loading,
  onFetchClusters,
  onSelectCluster,
  selectedCluster,
  clusterGraph,
  graphStats
}: {
  clusters: Cluster[];
  loading: boolean;
  onFetchClusters: () => void;
  onSelectCluster: (id: string) => void;
  selectedCluster: string | null;
  clusterGraph: Graph | null;
  graphStats: GraphStatistics | null;
}) {
  useEffect(() => {
    if (clusters.length === 0) {
      onFetchClusters();
    }
  }, []);

  const selectedClusterData = clusters.find(c => c.cluster_id === selectedCluster);

  return (
    <div className="space-y-6">
      {/* Header with cluster count */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">🎯 Thematic Clusters Overview</h2>
        <div className="bg-blue-50 rounded-lg px-4 py-2 border border-blue-200">
          <div className="text-xs font-semibold text-gray-600">Total Clusters</div>
          <div className="text-2xl font-bold text-blue-600">{clusters.length}</div>
        </div>
      </div>

      {/* Clusters Table */}
      <div className="rounded-xl overflow-hidden border-2 border-gray-100">
        {loading ? (
          <div className="text-gray-500 p-6 text-center">Loading clusters...</div>
        ) : clusters.length === 0 ? (
          <div className="text-gray-500 text-sm p-6 text-center">No clusters found. Generate reports first.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-900 border-b-2 border-gray-200">
                  <th className="px-4 py-3 text-left font-semibold text-blue-300 w-1/12">Cluster</th>
                  <th className="px-4 py-3 text-left font-semibold text-blue-300 w-1/3">Top Keywords</th>
                  <th className="px-4 py-3 text-left font-semibold text-blue-300 w-1/2">Sample Paper Titles</th>
                </tr>
              </thead>
              <tbody>
                {clusters.map((cluster, idx) => (
                  <tr
                    key={cluster.cluster_id}
                    onClick={() => onSelectCluster(cluster.cluster_id)}
                    className={`border-b cursor-pointer transition-all ${
                      selectedCluster === cluster.cluster_id
                        ? 'bg-blue-50 border-l-4 border-l-blue-500'
                        : idx % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <td className="px-4 py-3 font-semibold">
                      <div className="text-blue-600">{cluster.cluster_id}</div>
                    </td>
                    <td className="px-4 py-3 max-h-24 overflow-y-auto">
                      <div className="flex flex-wrap gap-1">
                        {cluster.keywords.slice(0, 15).map((kw, i) => (
                          <span key={i} className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded border border-blue-300">
                            {kw}
                          </span>
                        ))}
                        {cluster.keywords.length > 15 && (
                          <span className="text-xs text-gray-500 px-2 py-1">
                            +{cluster.keywords.length - 15} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-h-24 overflow-y-auto">
                      <ul className="text-sm space-y-1 list-inside">
                        {cluster.paper_titles && cluster.paper_titles.length > 0 ? (
                          <>
                            {cluster.paper_titles.slice(0, 5).map((title, i) => (
                              <li key={i} className="text-gray-700 leading-tight">
                                {title}
                              </li>
                            ))}
                            {cluster.paper_titles.length > 5 && (
                              <li className="text-gray-400 text-xs">
                                ... and {cluster.paper_titles.length - 5} more papers
                              </li>
                            )}
                          </>
                        ) : (
                          <li className="text-gray-400">No papers found for this cluster</li>
                        )}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Cluster Details */}
      {selectedCluster && selectedClusterData && clusterGraph ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Graph Visualization - spans 2 columns */}
          <div className="lg:col-span-2 bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm">
            <GraphVisualization graph={clusterGraph} />
          </div>

          {/* Right: Cluster Details Sidebar */}
          <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm space-y-4">
            {/* Cluster Title */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">
                {selectedClusterData.name}
              </h3>
              <p className="text-xs text-gray-500">{selectedClusterData.theme}</p>
            </div>

            {/* Statistics Grid */}
            {graphStats && (
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-100 rounded-lg p-2">
                  <div className="text-xs text-gray-600">Nodes</div>
                  <div className="text-lg font-bold text-blue-600">{graphStats.node_count}</div>
                </div>
                <div className="bg-gray-100 rounded-lg p-2">
                  <div className="text-xs text-gray-600">Edges</div>
                  <div className="text-lg font-bold text-green-600">{graphStats.edge_count}</div>
                </div>
                <div className="bg-gray-100 rounded-lg p-2">
                  <div className="text-xs text-gray-600">Density</div>
                  <div className="text-lg font-bold text-purple-600">{(graphStats.density * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-gray-100 rounded-lg p-2">
                  <div className="text-xs text-gray-600">Avg Degree</div>
                  <div className="text-lg font-bold text-amber-600">{graphStats.average_degree.toFixed(1)}</div>
                </div>
              </div>
            )}

            {/* Top Keywords */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Top Keywords</h4>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {clusterGraph.nodes.slice(0, 8).map((node) => (
                  <span
                    key={node.id}
                    className="block px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded border border-blue-300 truncate"
                    title={node.label}
                  >
                    • {node.label}
                  </span>
                ))}
                {clusterGraph.nodes.length > 8 && (
                  <div className="text-xs text-gray-500 text-center py-1">
                    +{clusterGraph.nodes.length - 8} more
                  </div>
                )}
              </div>
            </div>

            {/* Top Connections */}
            {clusterGraph.edges.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Top Connections</h4>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {clusterGraph.edges
                    .sort((a, b) => (b.weight || 0) - (a.weight || 0))
                    .slice(0, 5)
                    .map((edge, idx) => (
                      <div key={idx} className="bg-gray-100 rounded p-2 text-xs">
                        <div className="mb-1">
                          <span className="font-semibold text-blue-600">{edge.source}</span>
                          <span className="text-gray-400 mx-1">↔</span>
                          <span className="font-semibold text-green-600">{edge.target}</span>
                        </div>
                        <div className="font-semibold text-amber-600">
                          {edge.co_occurrence_count || Math.round((edge.weight || 0) * 100)} co-occ.
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function GraphsTab({
  clusters,
  selectedCluster,
  onSelectCluster,
  clusterGraph,
  graphStats,
  loading,
  onFetchClusters
}: {
  clusters: Cluster[];
  selectedCluster: string | null;
  onSelectCluster: (id: string) => void;
  clusterGraph: Graph | null;
  graphStats: GraphStatistics | null;
  loading: boolean;
  onFetchClusters: () => void;
}) {
  useEffect(() => {
    if (clusters.length === 0) {
      onFetchClusters();
    }
  }, []);

  const selectedClusterData = clusters.find(c => c.cluster_id === selectedCluster);

  return (
    <div className="space-y-6">
      {/* Header with cluster selector */}
      <div className="flex items-end gap-6">
        <div className="flex-1">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Select Cluster</label>
          {loading ? (
            <div className="text-gray-500 p-3">Loading...</div>
          ) : clusters.length === 0 ? (
            <div className="text-gray-500 text-sm p-3">No clusters found. Generate reports first.</div>
          ) : (
            <select
              value={selectedCluster || ''}
              onChange={(e) => onSelectCluster(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg bg-white text-gray-900 font-semibold focus:outline-none focus:border-pink-500 transition-colors"
            >
              <option value="">-- Select a cluster --</option>
              {clusters.map((cluster) => (
                <option key={cluster.cluster_id} value={cluster.cluster_id}>
                  {cluster.name} ({cluster.size} keywords)
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Summary Stats */}
        <div className="bg-blue-50 rounded-lg px-4 py-3 border border-blue-200">
          <div className="text-xs font-semibold text-gray-600">Total Clusters</div>
          <div className="text-2xl font-bold text-blue-600">{clusters.length}</div>
        </div>
      </div>

      {/* Full-width Graph */}
      {selectedCluster && clusterGraph ? (
        <div className="space-y-6">
          {/* Graph with full width */}
          <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm" style={{ minHeight: '600px' }}>
            <GraphVisualization graph={clusterGraph} />
          </div>

          {/* Details below graph */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Cluster Info and Statistics */}
            <div className="lg:col-span-2 bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm space-y-6">
              {/* Cluster Title */}
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">
                  {selectedClusterData?.name}
                </h3>
                <p className="text-sm text-gray-500">{selectedClusterData?.theme}</p>
              </div>

              {/* Statistics Grid */}
              {graphStats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200">
                    <div className="text-xs font-semibold text-gray-600">Nodes</div>
                    <div className="text-2xl font-bold text-blue-600">{graphStats.node_count}</div>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 border border-green-200">
                    <div className="text-xs font-semibold text-gray-600">Edges</div>
                    <div className="text-2xl font-bold text-green-600">{graphStats.edge_count}</div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 border border-purple-200">
                    <div className="text-xs font-semibold text-gray-600">Density</div>
                    <div className="text-2xl font-bold text-purple-600">{(graphStats.density * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-3 border border-amber-200">
                    <div className="text-xs font-semibold text-gray-600">Avg Degree</div>
                    <div className="text-2xl font-bold text-amber-600">{graphStats.average_degree.toFixed(1)}</div>
                  </div>
                </div>
              )}

              {/* Keywords */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Keywords in Cluster ({clusterGraph.nodes.length})</h4>
                <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
                  {clusterGraph.nodes.map((node) => (
                    <span
                      key={node.id}
                      className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs border border-blue-300 font-medium"
                    >
                      {node.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Top Connections */}
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Top Connections</h4>
              {clusterGraph.edges.length > 0 ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {clusterGraph.edges
                    .sort((a, b) => (b.weight || 0) - (a.weight || 0))
                    .slice(0, 10)
                    .map((edge, idx) => (
                      <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-sm">
                        <div className="mb-2">
                          <span className="font-semibold text-blue-600">{edge.source}</span>
                          <span className="text-gray-400 mx-2">↔</span>
                          <span className="font-semibold text-green-600">{edge.target}</span>
                        </div>
                        <div className="font-semibold text-amber-600 text-xs">
                          {edge.co_occurrence_count || Math.round((edge.weight || 0) * 100)} co-occurrences
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-gray-500 text-sm">No connections found</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-gray-100 p-12 text-center text-gray-500" style={{ minHeight: '500px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Select a cluster from the dropdown to view its connectivity graph
        </div>
      )}
    </div>
  );
}

function KnowledgeGraphTab({
  graph,
  loading,
  onRefresh
}: {
  graph: any;
  loading: boolean;
  onRefresh: () => void;
}) {
  useEffect(() => {
    if (!graph) {
      onRefresh();
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">🧠 Unified Knowledge Graph</h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? '⏳ Loading...' : '🔄 Refresh'}
        </button>
      </div>

      {loading ? (
        <div className="text-gray-500 p-8 text-center">Loading knowledge graph...</div>
      ) : !graph ? (
        <div className="bg-white rounded-2xl border-2 border-gray-100 p-8 text-center text-gray-500">Knowledge graph not found. Generate reports first.</div>
      ) : (
        <div className="space-y-6">
          {/* Graph Visualization */}
          {graph.nodes && graph.edges && (
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-4 shadow-sm">
              <GraphVisualization
                graph={{
                  nodes: graph.nodes.filter((n: any) => !n.id.startsWith('cluster_')),
                  edges: graph.edges.filter((e: any) => !e.source.startsWith('cluster_') && !e.target.startsWith('cluster_'))
                }}
              />
            </div>
          )}

          {/* Statistics - Filtered (Keywords only, without cluster nodes) */}
          {graph.nodes && graph.edges && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <div className="text-xs font-semibold text-gray-600 mb-1">Keyword Nodes</div>
                <div className="text-2xl font-bold text-blue-600">{graph.nodes.filter((n: any) => !n.id.startsWith('cluster_')).length}</div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <div className="text-xs font-semibold text-gray-600 mb-1">Co-occurrence Edges</div>
                <div className="text-2xl font-bold text-green-600">{graph.edges.filter((e: any) => !e.source.startsWith('cluster_') && !e.target.startsWith('cluster_')).length}</div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                <div className="text-xs font-semibold text-gray-600 mb-1">Density</div>
                <div className="text-2xl font-bold text-purple-600">{graph.statistics?.density ? (graph.statistics.density * 100).toFixed(1) : 'N/A'}%</div>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-4 border border-amber-200">
                <div className="text-xs font-semibold text-gray-600 mb-1">Avg Degree</div>
                <div className="text-2xl font-bold text-amber-600">{graph.statistics?.average_degree?.toFixed(1) || 'N/A'}</div>
              </div>
              <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg p-4 border border-pink-200">
                <div className="text-xs font-semibold text-gray-600 mb-1">Components</div>
                <div className="text-2xl font-bold text-pink-600">{graph.statistics?.components || 'N/A'}</div>
              </div>
            </div>
          )}

          {/* Hub Nodes */}
          {graph.analysis?.hub_nodes && graph.analysis.hub_nodes.length > 0 && (
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">🌟 Hub Nodes (Central Keywords)</h3>
              <div className="flex flex-wrap gap-2">
                {graph.analysis.hub_nodes.slice(0, 10).map((nodeId: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm border border-blue-300 font-semibold"
                  >
                    {nodeId}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Communities */}
          {graph.analysis?.communities && graph.analysis.communities.length > 0 && (
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">🔗 Detected Communities ({graph.analysis.communities.length})</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {graph.analysis.communities.slice(0, 5).map((community: any, idx: number) => (
                  <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="text-sm font-semibold text-gray-900 mb-2">
                      Community {idx + 1} ({community.nodes.length} nodes)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {community.nodes.slice(0, 8).map((nodeId: string, nIdx: number) => (
                        <span
                          key={nIdx}
                          className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
                        >
                          {nodeId}
                        </span>
                      ))}
                      {community.nodes.length > 8 && (
                        <span className="px-2 py-1 bg-gray-200 text-gray-600 text-xs">
                          +{community.nodes.length - 8} more
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Central Nodes */}
          {graph.analysis?.central_nodes && graph.analysis.central_nodes.length > 0 && (
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Most Central Nodes</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {graph.analysis.central_nodes.slice(0, 5).map((node: any, idx: number) => (
                  <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200 flex items-center justify-between text-sm">
                    <span className="font-semibold text-gray-900">{node.node_id}</span>
                    <div className="flex gap-4 text-xs">
                      <span className="text-blue-600 font-semibold">
                        Degree: {(node.degree_centrality || 0).toFixed(2)}
                      </span>
                      <span className="text-green-600 font-semibold">
                        Between: {(node.betweenness_centrality || 0).toFixed(2)}
                      </span>
                      <span className="text-amber-600 font-semibold">
                        Close: {(node.closeness_centrality || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MockKnowledgeGraphTab({
  graph,
  loading,
  onRefresh
}: {
  graph: any;
  loading: boolean;
  onRefresh: () => void;
}) {
  return null;
}
