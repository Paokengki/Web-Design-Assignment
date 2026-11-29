<?php
require __DIR__ . '/../app/bootstrap.php';

// Sign-out is POST + CSRF so a link on another site cannot log people out.
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_valid()) redirect('index.php');

if (($_POST['who'] ?? '') === 'staff') {
	session_end_staff();
	session_regenerate_id(true);
	redirect('auth/staff_login.php');
}

session_end_customer();
session_regenerate_id(true);
redirect('index.php');
