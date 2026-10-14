CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255),
    role VARCHAR(50) NOT NULL DEFAULT 'admin',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login TIMESTAMPTZ
);

CREATE TABLE marketplaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255),
    country VARCHAR(100),
    api_key_hash VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sellers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    marketplace_id UUID REFERENCES marketplaces(id),
    external_seller_id VARCHAR(255),
    name VARCHAR(255) NOT NULL,
    seller_url TEXT,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    marketplace_id UUID REFERENCES marketplaces(id),
    external_product_id VARCHAR(255),
    title TEXT NOT NULL,
    brand VARCHAR(255),
    category VARCHAR(255),
    price NUMERIC(12,2),
    currency VARCHAR(10),
    product_url TEXT,
    seller_id UUID REFERENCES sellers(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviewers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    marketplace_id UUID REFERENCES marketplaces(id),
    external_reviewer_id VARCHAR(255),
    username VARCHAR(255),
    review_count INTEGER DEFAULT 0,
    first_review_date TIMESTAMPTZ,
    last_review_date TIMESTAMPTZ,
    risk_score NUMERIC(5,2) DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    marketplace_id UUID REFERENCES marketplaces(id),
    source VARCHAR(100) NOT NULL,
    upload_type VARCHAR(100) NOT NULL,
    file_name VARCHAR(255),
    raw_data_url TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'queued',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ
);

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id),
    seller_id UUID REFERENCES sellers(id),
    marketplace_id UUID REFERENCES marketplaces(id),
    reviewer_id UUID REFERENCES reviewers(id),
    review_title TEXT,
    review_text TEXT NOT NULL,
    rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
    sentiment_score NUMERIC(5,4),
    review_date TIMESTAMPTZ NOT NULL,
    review_language VARCHAR(20),
    ip_hash VARCHAR(255),
    device_hash VARCHAR(255),
    user_agent_hash VARCHAR(255),
    duplicate_group_id UUID,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
    text_length INTEGER,
    sentiment_polarity NUMERIC(5,4),
    sentiment_intensity NUMERIC(5,4),
    repetition_ratio NUMERIC(5,4),
    duplicate_similarity_score NUMERIC(5,4),
    burst_score NUMERIC(5,4),
    timing_score NUMERIC(5,4),
    review_frequency_score NUMERIC(5,4),
    rating_deviation_score NUMERIC(5,4),
    similarity_cluster_id UUID,
    extracted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
    model_version VARCHAR(100) NOT NULL,
    prediction_label VARCHAR(50) NOT NULL,
    confidence_score NUMERIC(5,4) NOT NULL,
    probability_genuine NUMERIC(5,4),
    probability_suspicious NUMERIC(5,4),
    review_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    explanation_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_explanations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
    explanation_json JSONB NOT NULL,
    top_reasons TEXT[],
    reason_count INTEGER,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE suspicious_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_type VARCHAR(100) NOT NULL,
    affected_review_id UUID REFERENCES reviews(id),
    product_id UUID REFERENCES products(id),
    seller_id UUID REFERENCES sellers(id),
    severity VARCHAR(50) NOT NULL,
    metadata_json JSONB,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_clusters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cluster_type VARCHAR(100) NOT NULL,
    product_id UUID REFERENCES products(id),
    seller_id UUID REFERENCES sellers(id),
    centroid_similarity NUMERIC(5,4),
    members_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cluster_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cluster_id UUID REFERENCES review_clusters(id) ON DELETE CASCADE,
    review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
    similarity_score NUMERIC(5,4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_risk_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    risk_score NUMERIC(5,2) NOT NULL,
    trust_score NUMERIC(5,2) NOT NULL,
    suspicious_review_count INTEGER DEFAULT 0,
    review_burst_count INTEGER DEFAULT 0,
    last_calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE seller_risk_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
    risk_score NUMERIC(5,2) NOT NULL,
    risk_band VARCHAR(50),
    suspicious_review_count INTEGER DEFAULT 0,
    review_burst_count INTEGER DEFAULT 0,
    last_calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE model_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name VARCHAR(255) NOT NULL,
    version VARCHAR(100) NOT NULL,
    training_dataset VARCHAR(255),
    metrics_json JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    deployed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE predictions_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID REFERENCES reviews(id),
    model_version VARCHAR(100),
    predicted_label VARCHAR(50),
    actual_label VARCHAR(50),
    human_override BOOLEAN DEFAULT FALSE,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id),
    seller_id UUID REFERENCES sellers(id),
    alert_type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    key_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    scopes TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id),
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID,
    action VARCHAR(100) NOT NULL,
    metadata_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE review_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
    embedding vector(768),
    embedding_model VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_product_date ON reviews(product_id, review_date);
CREATE INDEX idx_reviews_seller_date ON reviews(seller_id, review_date);
CREATE INDEX idx_reviews_reviewer_date ON reviews(reviewer_id, review_date);
CREATE INDEX idx_reviews_marketplace ON reviews(marketplace_id, review_date);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_review_predictions_label ON review_predictions(prediction_label);
CREATE INDEX idx_product_risk_scores_product ON product_risk_scores(product_id);
CREATE INDEX idx_seller_risk_scores_seller ON seller_risk_scores(seller_id);
CREATE INDEX idx_alerts_status ON alerts(status, created_at);
CREATE INDEX idx_review_text_gin ON reviews USING gin (to_tsvector('english', review_text));
