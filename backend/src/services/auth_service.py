def get_jwt_claims(event):
    if not isinstance(event, dict):
        return {}

    authorizer = (
        event.get("requestContext", {})
        .get("authorizer", {})
    )
    if not isinstance(authorizer, dict):
        return {}

    # Support both API Gateway HTTP API v2 (jwt.claims) and REST API v1 (claims).
    jwt_section = authorizer.get("jwt")
    if isinstance(jwt_section, dict) and isinstance(jwt_section.get("claims"), dict):
        return jwt_section["claims"]

    claims = authorizer.get("claims")
    if isinstance(claims, dict):
        return claims

    return {}


def is_coordinator(event):
    claims = get_jwt_claims(event)
    groups = claims.get("cognito:groups", [])

    if isinstance(groups, str):
        cleaned = groups.strip().strip("[]")
        groups = [
            group.strip().strip('"').strip("'")
            for group in cleaned.replace(" ", ",").split(",")
            if group.strip().strip('"').strip("'")
        ]

    return any(str(group).strip().lower() == "coordinator" for group in groups)
