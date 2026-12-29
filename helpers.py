from functools import wraps

from flask import redirect, session, url_for


def login_required(function):
    """Require a logged-in user to access a route."""

    @wraps(function)
    def decorated_function(*args, **kwargs):

        # Check whether the user is logged in
        if session.get("user_id") is None:
            return redirect(url_for("login"))

        return function(*args, **kwargs)

    return decorated_function
