# Database Schema - Histocy v0.2.0

This document outlines the PostgreSQL schema planned for v0.2.0, which introduces persistent storage and user authentication.

## Overview

The database will support:
- User authentication and profiles
- Scene persistence and ownership
- Conversation history archival
- Scene metadata and tagging
- User preferences and settings

## Tables

### 1. users
Stores user account information.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(255),
    avatar_url VARCHAR(500),
    bio TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT true,
    INDEX idx_email (email),
    INDEX idx_username (username),
    INDEX idx_created_at (created_at)
);
```

### 2. scenes
Stores historical scenes created by users.

```sql
CREATE TABLE scenes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    document_text TEXT NOT NULL,
    tone VARCHAR(50),
    generated_data JSONB NOT NULL,
    -- Generated scene structure (characters, setting, etc)
    
    is_public BOOLEAN NOT NULL DEFAULT false,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
    
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at),
    INDEX idx_is_public (is_public),
    FULLTEXT INDEX idx_title_description (title, description)
);
```

### 3. conversations
Stores conversation history between users and scene characters.

```sql
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    character_name VARCHAR(255) NOT NULL,
    
    -- Metadata
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    message_count INTEGER DEFAULT 0,
    is_archived BOOLEAN DEFAULT false,
    
    INDEX idx_user_id (user_id),
    INDEX idx_scene_id (scene_id),
    INDEX idx_character_name (character_name),
    INDEX idx_started_at (started_at)
);
```

### 4. messages
Stores individual messages in conversations.

```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    
    sender_type ENUM('user', 'character') NOT NULL,
    sender_name VARCHAR(255),
    
    content TEXT NOT NULL,
    metadata JSONB,
    -- Emotion, tone, metadata from Claude response
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_conversation_id (conversation_id),
    INDEX idx_created_at (created_at),
    INDEX idx_sender_type (sender_type)
);
```

### 5. scene_tags
Tagging system for scenes (many-to-many).

```sql
CREATE TABLE scene_tags (
    id SERIAL PRIMARY KEY,
    scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_scene_tag (scene_id, tag),
    INDEX idx_tag (tag)
);
```

### 6. scene_favorites
Tracks user's favorite scenes.

```sql
CREATE TABLE scene_favorites (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_scene (user_id, scene_id),
    INDEX idx_user_id (user_id),
    INDEX idx_scene_id (scene_id)
);
```

### 7. scene_shares
Tracks scene sharing permissions.

```sql
CREATE TABLE scene_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    shared_with_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    permission_level ENUM('view', 'edit', 'admin') DEFAULT 'view',
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_scene_id (scene_id),
    INDEX idx_shared_with_user_id (shared_with_user_id)
);
```

### 8. user_preferences
Stores user settings and preferences.

```sql
CREATE TABLE user_preferences (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    
    theme VARCHAR(20) DEFAULT 'dark',
    -- 'dark', 'light', 'auto'
    
    language VARCHAR(10) DEFAULT 'en',
    notifications_enabled BOOLEAN DEFAULT true,
    newsletter_subscribed BOOLEAN DEFAULT true,
    
    default_scene_tone VARCHAR(50) DEFAULT 'dramatic',
    max_conversation_length INTEGER DEFAULT 50,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_user_id (user_id)
);
```

### 9. api_keys
For future API access control.

```sql
CREATE TABLE api_keys (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    key VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(255),
    
    last_used_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP,
    
    INDEX idx_user_id (user_id),
    INDEX idx_key (key)
);
```

### 10. audit_log
Track important actions for auditing.

```sql
CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id VARCHAR(255),
    
    details JSONB,
    
    ip_address VARCHAR(45),
    user_agent TEXT,
    
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
);
```

## Relationships

```
users
  ├── scenes (1:N) - User creates many scenes
  ├── conversations (1:N) - User has many conversations
  ├── scene_favorites (1:N) - User favorites scenes
  ├── scene_shares (1:N) - User shares scenes
  ├── user_preferences (1:1) - User has preferences
  └── api_keys (1:N) - User has API keys

scenes
  ├── messages (1:N) - Scene has messages
  ├── scene_tags (1:N) - Scene has tags
  ├── scene_favorites (1:N) - Scene is favorited
  └── scene_shares (1:N) - Scene is shared

conversations
  └── messages (1:N) - Conversation has messages
```

## Indexes Strategy

- User lookups: idx_email, idx_username
- Scene discovery: idx_user_id, idx_is_public, idx_created_at
- Full-text search: FULLTEXT on title/description (future)
- Conversation queries: idx_conversation_id, idx_created_at
- Performance: Indexes on all foreign keys and commonly filtered columns

## Partitioning Strategy (for scale)

For high-volume scenarios:
- `messages` table: Partition by conversation_id (hash) or created_at (range)
- `audit_log` table: Partition by created_at (monthly)
- `scenes` table: Partition by user_id (hash) for multi-tenant isolation

## Migration Order (v0.2.0)

1. Create `users` table
2. Create `user_preferences` table
3. Create `scenes` table
4. Create `conversations` table
5. Create `messages` table
6. Create `scene_tags` table
7. Create `scene_favorites` table
8. Create `scene_shares` table
9. Create `api_keys` table
10. Create `audit_log` table

## TypeORM/Prisma Entities

This schema will be implemented using either:
- **TypeORM** - For full-featured ORM with decorators
- **Prisma** - For schema-first, type-safe database access

### TypeORM Example (User Entity)

```typescript
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ unique: true })
  username!: string;

  @Column()
  passwordHash!: string;

  @Column({ nullable: true })
  displayName?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => Scene, scene => scene.user)
  scenes!: Scene[];

  @OneToOne(() => UserPreferences, pref => pref.user)
  preferences!: UserPreferences;
}
```

## Connection Pool Settings

```typescript
{
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'histocy',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'histocy',
  entities: ['src/entities/**/*.ts'],
  migrations: ['src/migrations/**/*.ts'],
  
  // Connection pool
  extra: {
    min: 2,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  }
}
```

## Performance Considerations

1. **Connection pooling**: Use min=2, max=10 connections
2. **Query optimization**: Eager load relationships where possible
3. **Pagination**: Always paginate scene listings
4. **Caching**: Redis cache for frequently accessed scenes
5. **Archival**: Move old conversations to separate table annually

## Security Considerations

1. **Password hashing**: Use bcrypt with salt rounds >= 10
2. **Input validation**: Validate all user inputs
3. **SQL injection**: Use parameterized queries (TypeORM/Prisma handle this)
4. **Row-level security**: Implement PostgreSQL RLS policies
5. **Audit logging**: Log all user actions

---

_This schema is planned for v0.2.0 (Q3 2026). Will be implemented incrementally._
