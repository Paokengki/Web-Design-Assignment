<?php
date_default_timezone_set('Asia/Kuala_Lumpur');

$sessionState = session_status();
if ($sessionState === PHP_SESSION_NONE) {
	session_start();
}

$error_message = "";
require_once __DIR__ . '/app/db_config.php';
$conn = cafe_mysqli();
if ($conn->connect_error) {
	die("Connection failed: " . $conn->connect_error);
}

// Load restaurant data only for the home page.
$result = null;
$currentScript = basename((string) ($_SERVER['PHP_SELF'] ?? ''));
if ($currentScript === 'home.php') {
	$sql = "SELECT * FROM Restaurant";
	$result = $conn->query($sql);

	if ($result === false) {
		die("Failed to fetch restaurants: " . $conn->error);
	}
}
// Route the landing buttons to the login forms before any output is sent.
if (isset($_POST['Member_login'])) {
	header("Location: login/_member_login.php");
	exit();
}

if (isset($_POST['Admin_login'])) {
	header("Location: login/_admin_login.php");
	exit();
}

// Handle member login submissions.
if (isset($_POST['Login_btn'])) {
    $user_input = trim((string) ($_POST['User_name'] ?? ''));
    $pass_input = (string) ($_POST['password'] ?? '');

    $stmt = $conn->prepare("SELECT User_id, User_name, Password, Suspend FROM User WHERE (User_name = ? OR Email = ?) AND Deleted_at IS NULL LIMIT 1");
    $stmt->bind_param("ss", $user_input, $user_input);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 1) {
        $row = $result->fetch_assoc();

        if ($row['Suspend'] == 1) {
            $error_message = "Your account has been suspended. Please contact the administrator.";
        } else {
            // Support both hashed passwords (new accounts) and legacy plain text values.
            $is_valid_password = password_verify($pass_input, $row['Password']) || ($pass_input === $row['Password']);

            if ($is_valid_password) {
                // Same role-isolation rule as the modern auth/ login: a session is
                // either a Customer or a Staff session, never both. app/session_roles.php
                // is a dependency-free copy of the helpers in app/bootstrap.php, because
                // bootstrap.php declares(strict_types=1) and therefore cannot be included
                // from the middle of this legacy file.
                require_once __DIR__ . '/app/session_roles.php';
                session_become_customer((int) $row['User_id'], (string) $row['User_name']);
                header("Location: ../sidebar/home.php");
                exit();
            } else {
                $error_message = "Incorrect Password!";
            }
        }
    } else {
        $error_message = "User not found!";
    }
    $stmt->close();
}

// Clear the session and send the user back to the login screen.
if (isset($_POST['Logout_btn'])) {
	session_unset();
	session_destroy();
	header("Location: _login_base.php");
	exit();
}
?>