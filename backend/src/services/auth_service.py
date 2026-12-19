def is_coordinator(event):
    authorizer = (
        event.get("requestContext", {})
        .get("authorizer", {})
    )

    claims = authorizer.get("claims", {})
    groups = claims.get("cognito:groups", [])

    if isinstance(groups, str):
        groups = [
            group.strip()
            for group in groups.split(",")
            if group.strip()
        ]

    return "coordinator" in groups
