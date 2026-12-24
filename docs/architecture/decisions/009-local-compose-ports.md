# ADR 009: Local Compose host ports

- Status: Accepted
- Date: 2026-12-24

## Context

The development machine already runs other Postgres and Redis containers on the default host ports 5432 and 6379. Binding Duolin to those ports would collide with existing local services.

## Decision

Docker Compose publishes:

- Postgres/pgvector on host port `5433`
- Redis on host port `6380`

`.env.example` uses those ports. Inside the Compose network, the containers still listen on 5432 and 6379.

## Consequences

- Local setup does not require stopping unrelated databases.
- Documentation and env examples must keep the remapped ports.

## Alternatives considered

- Reuse the existing host Postgres: rejected because that instance is not the pgvector image and belongs to another project.
- Stop other containers: rejected as unnecessarily disruptive.
