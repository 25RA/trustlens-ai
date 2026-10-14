from __future__ import annotations

from collections import Counter, defaultdict

import networkx as nx


def build_review_graph(reviews: list[dict]) -> nx.Graph:
    graph = nx.Graph()
    for review in reviews:
        reviewer_id = review.get('reviewer_id')
        product_id = review.get('product_id')
        seller_id = review.get('seller_id')

        if reviewer_id:
            graph.add_node(reviewer_id, type='reviewer')
        if product_id:
            graph.add_node(product_id, type='product')
        if seller_id:
            graph.add_node(seller_id, type='seller')

        if reviewer_id and product_id:
            graph.add_edge(reviewer_id, product_id, relation='reviewed')
        if product_id and seller_id:
            graph.add_edge(product_id, seller_id, relation='sold_by')
        if reviewer_id and seller_id:
            graph.add_edge(reviewer_id, seller_id, relation='reviewed_seller')

    return graph


def detect_suspicious_clusters(graph: nx.Graph) -> list[dict]:
    suspicious = []
    for component in nx.connected_components(graph):
        nodes = list(component)
        if len(nodes) < 3:
            continue

        edge_count = graph.subgraph(nodes).number_of_edges()
        reviewer_nodes = [n for n in nodes if graph.nodes[n].get('type') == 'reviewer']
        product_nodes = [n for n in nodes if graph.nodes[n].get('type') == 'product']
        seller_nodes = [n for n in nodes if graph.nodes[n].get('type') == 'seller']

        score = min(1.0, (len(nodes) / 12) + (edge_count / max(len(nodes) * 2, 1)) * 0.5)
        if (reviewer_nodes and seller_nodes) or (len(product_nodes) >= 2 and len(reviewer_nodes) >= 2):
            suspicious.append({
                'cluster_size': len(nodes),
                'nodes': nodes,
                'reviewer_count': len(reviewer_nodes),
                'product_count': len(product_nodes),
                'seller_count': len(seller_nodes),
                'score': round(score, 4),
            })
    return suspicious


def compute_reviewer_graph_features(reviews: list[dict]) -> dict:
    graph = build_review_graph(reviews)
    reviewer_counts = Counter()
    product_review_counts = Counter()
    for review in reviews:
        reviewer = review.get('reviewer_id')
        product = review.get('product_id')
        if reviewer:
            reviewer_counts[reviewer] += 1
        if product:
            product_review_counts[product] += 1

    suspicious_clusters = detect_suspicious_clusters(graph)
    return {
        'graph_nodes': graph.number_of_nodes(),
        'graph_edges': graph.number_of_edges(),
        'cluster_count': len(suspicious_clusters),
        'max_cluster_size': max((c['cluster_size'] for c in suspicious_clusters), default=0),
        'reviewer_activity_peak': max(reviewer_counts.values(), default=0),
        'product_review_peak': max(product_review_counts.values(), default=0),
        'graph_suspicion_score': round(sum(c['score'] for c in suspicious_clusters) / max(len(suspicious_clusters), 1), 4),
    }
