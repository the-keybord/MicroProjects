<?php
/**
 * Entrypoint & Health Endpoint for feedbackCourses on PHP shared hosting
 * Target Backend: https://db.zece.info
 * Assigned Prefix: feedco_
 * Dedicated Service User: feedco@zece.info
 *
 * Security: No passwords are stored in this file or in Git.
 * Optional server-side secrets can be placed in gitignored config.local.php.
 */

if (file_exists(__DIR__ . '/config.local.php')) {
    require_once __DIR__ . '/config.local.php';
}

if (isset($_GET['health'])) {
    header('Content-Type: application/json');
    echo json_encode([
        'ok' => true,
        'project' => 'feedbackCourses',
        'prefix' => 'feedco_',
        'user' => 'feedco@zece.info',
        'backend' => 'https://db.zece.info',
    ]);
    exit;
}

readfile(__DIR__ . '/index.html');
