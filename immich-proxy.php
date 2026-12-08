<?php
/**
 * Lightweight Immich CORS Proxy for feedbackCourses Admin Panel
 * Forwards authenticated Immich API requests from the admin browser UI
 * when the Immich server does not expose CORS headers.
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, x-api-key, x-immich-url, x-immich-path');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$immichUrl = trim($_SERVER['HTTP_X_IMMICH_URL'] ?? ($_GET['base'] ?? ''));
$immichPath = trim($_SERVER['HTTP_X_IMMICH_PATH'] ?? ($_GET['path'] ?? ''));
$apiKey = trim($_SERVER['HTTP_X_API_KEY'] ?? '');

if (!$immichUrl || !$immichPath || !$apiKey) {
    http_response_code(400);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Missing Immich URL, path, or API key']);
    exit;
}

// Restrict proxied paths strictly to safe read-only Immich API endpoints
$allowed = preg_match('#^/api/(server/ping|server/about|search/metadata|assets/[A-Za-z0-9_-]+/thumbnail(\?.*)?)$#', $immichPath);
if (!$allowed) {
    http_response_code(403);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Endpoint not allowed through proxy']);
    exit;
}

$target = rtrim($immichUrl, '/') . $immichPath;
$method = $_SERVER['REQUEST_METHOD'] === 'POST' ? 'POST' : 'GET';

$ch = curl_init($target);
$headers = [
    'x-api-key: ' . $apiKey,
    'Accept: */*',
];

if ($method === 'POST') {
    $body = file_get_contents('php://input');
    $headers[] = 'Content-Type: application/json';
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
}

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => $headers,
    CURLOPT_TIMEOUT        => 20,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_HEADER         => true,
]);

$raw = curl_exec($ch);
if ($raw === false) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Immich request failed: ' . $err]);
    exit;
}

$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
$contentType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'application/octet-stream';
curl_close($ch);

$responseBody = substr($raw, $headerSize);
http_response_code($status);
header('Content-Type: ' . $contentType);
echo $responseBody;
