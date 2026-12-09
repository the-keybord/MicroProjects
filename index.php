<?php
/**
 * Server-Side Entrypoint & Open Graph Metadata Injector for feedbackCourses
 * Target Backend: https://db.zece.info
 * Assigned Prefix: feedco_
 *
 * When a private parent link (?g=<random>-<course-slug>) is shared in
 * WhatsApp, Telegram, Viber, iMessage, or Messenger, this script fetches
 * the group's public metadata & latest published monthly report from
 * PocketBase and injects localized Open Graph / Twitter meta tags into <head>.
 */

if (file_exists(__DIR__ . '/config.local.php')) {
    require_once __DIR__ . '/config.local.php';
}

define('FEEDCO_PB_URL', 'https://db.zece.info');

if (isset($_GET['health'])) {
    header('Content-Type: application/json');
    echo json_encode([
        'ok' => true,
        'project' => 'feedbackCourses',
        'prefix' => 'feedco_',
        'user' => 'feedco@zece.info',
        'backend' => FEEDCO_PB_URL,
    ]);
    exit;
}

function feedco_pb_get_json(string $path): ?array {
    if (!function_exists('curl_init')) return null;
    $ch = curl_init(FEEDCO_PB_URL . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Accept: application/json'],
        CURLOPT_TIMEOUT        => 3,
        CURLOPT_CONNECTTIMEOUT => 2,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $raw = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code >= 200 && $code < 300 && $raw) {
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : null;
    }
    return null;
}

function feedco_month_name(int $month, string $lang): string {
    $months = [
        'ro' => ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'],
        'ru' => ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],
        'en' => ['January','February','March','April','May','June','July','August','September','October','November','December'],
    ];
    $list = $months[$lang] ?? $months['ro'];
    return $list[$month - 1] ?? ('Month ' . $month);
}

function feedco_summary_label(string $lang): string {
    if ($lang === 'ru') return 'Отчёт за месяц';
    if ($lang === 'en') return 'Monthly Report';
    return 'Raport lunar';
}

function feedco_truncate(string $text, int $maxLen = 160): string {
    $clean = trim(preg_replace('/\s+/u', ' ', $text));
    if (function_exists('mb_strlen') && mb_strlen($clean, 'UTF-8') > $maxLen) {
        return rtrim(mb_substr($clean, 0, $maxLen - 1, 'UTF-8')) . '…';
    }
    if (strlen($clean) > $maxLen) {
        return rtrim(substr($clean, 0, $maxLen - 3)) . '...';
    }
    return $clean;
}

function feedco_e(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

$html = file_get_contents(__DIR__ . '/index.html');
$token = trim((string)($_GET['g'] ?? $_GET['token'] ?? ''));

if ($token !== '' && preg_match('/^[A-Za-z0-9_-]{4,140}$/', $token)) {
    $filter = rawurlencode("share_token='" . str_replace("'", "\\'", $token) . "'");
    $courseData = feedco_pb_get_json("/api/collections/feedco_courses/records?filter={$filter}&perPage=1");
    $course = $courseData['items'][0] ?? null;

    if ($course && !empty($course['id'])) {
        $lang = in_array($course['language'] ?? 'ro', ['ro', 'ru', 'en'], true) ? $course['language'] : 'ro';
        $courseTitle = trim((string)($course['title'] ?? 'Course'));
        $schedule = trim((string)($course['schedule'] ?? ''));

        $repFilter = rawurlencode("course='" . str_replace("'", "\\'", $course['id']) . "' && published=true");
        $repData = feedco_pb_get_json("/api/collections/feedco_reports/records?filter={$repFilter}&sort=-year,-month&perPage=1");
        $latest = $repData['items'][0] ?? null;

        $ogTitle = $courseTitle . ' — ' . feedco_summary_label($lang);
        $ogDesc = $schedule !== '' ? $schedule : ($course['description'] ?? 'Monthly course progress report and photo gallery.');
        $ogImage = '';

        if ($latest) {
            $mLabel = feedco_month_name((int)($latest['month'] ?? 1), $lang) . ' ' . (int)($latest['year'] ?? date('Y'));
            $ogTitle = $courseTitle . ' · ' . $mLabel;
            $headline = trim((string)($latest['headline'] ?? ''));
            $summary = trim((string)($latest['summary'] ?? ''));
            $descRaw = $headline !== '' && $summary !== '' ? ($headline . ' — ' . $summary) : ($headline ?: $summary);
            if ($descRaw !== '') {
                $ogDesc = feedco_truncate($descRaw, 170);
            }

            if (!empty($latest['photos']) && is_array($latest['photos'])) {
                $coll = rawurlencode((string)($latest['collectionId'] ?? 'feedco_reports'));
                $recId = rawurlencode((string)$latest['id']);
                $fname = rawurlencode((string)$latest['photos'][0]);
                $ogImage = FEEDCO_PB_URL . "/api/files/{$coll}/{$recId}/{$fname}?thumb=1200x0";
            } elseif (!empty($latest['photo_urls']) && is_array($latest['photo_urls'])) {
                $first = $latest['photo_urls'][0];
                $url = is_string($first) ? $first : ($first['url'] ?? '');
                if (is_string($url) && preg_match('#^https?://#i', $url)) {
                    $ogImage = $url;
                }
            }
        }

        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'] ?? '';
        $reqUri = $_SERVER['REQUEST_URI'] ?? '';
        $canonicalUrl = $host !== '' ? ($scheme . '://' . $host . $reqUri) : '';

        $metaLines = [
            '<meta name="description" content="' . feedco_e($ogDesc) . '" />',
            '<meta property="og:type" content="website" />',
            '<meta property="og:site_name" content="feedbackCourses" />',
            '<meta property="og:title" content="' . feedco_e($ogTitle) . '" />',
            '<meta property="og:description" content="' . feedco_e($ogDesc) . '" />',
        ];
        if ($canonicalUrl !== '') {
            $metaLines[] = '<meta property="og:url" content="' . feedco_e($canonicalUrl) . '" />';
        }
        if ($ogImage !== '') {
            $metaLines[] = '<meta property="og:image" content="' . feedco_e($ogImage) . '" />';
            $metaLines[] = '<meta name="twitter:image" content="' . feedco_e($ogImage) . '" />';
        }
        $metaLines[] = '<meta name="twitter:card" content="' . ($ogImage !== '' ? 'summary_large_image' : 'summary') . '" />';
        $metaLines[] = '<meta name="twitter:title" content="' . feedco_e($ogTitle) . '" />';
        $metaLines[] = '<meta name="twitter:description" content="' . feedco_e($ogDesc) . '" />';

        $html = preg_replace(
            '#<title>.*?</title>#s',
            '<title>' . feedco_e($ogTitle) . '</title>',
            $html,
            1
        );
        $html = preg_replace(
            '#<!-- FEEDCO_OG_META -->.*?<!-- /FEEDCO_OG_META -->#s',
            "<!-- FEEDCO_OG_META -->\n  " . implode("\n  ", $metaLines) . "\n  <!-- /FEEDCO_OG_META -->",
            $html,
            1
        );
    }
}

header('Content-Type: text/html; charset=UTF-8');
echo $html;
