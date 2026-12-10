<?php
declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');

const MEETINGS_DIR = __DIR__ . DIRECTORY_SEPARATOR . 'meetings';
const SPEAKERS_FILE = __DIR__ . DIRECTORY_SEPARATOR . 'speakers.md';

/**
 * Escape HTML safely in UTF-8.
 */
function e(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Create a clean URL-safe heading anchor ID from Romanian/Unicode text.
 */
function slugify(string $text): string
{
    $map = [
        'ă' => 'a', 'Ă' => 'a', 'â' => 'a', 'Â' => 'a', 'î' => 'i', 'Î' => 'i',
        'ș' => 's', 'Ș' => 's', 'ş' => 's', 'Ş' => 's', 'ț' => 't', 'Ț' => 't', 'ţ' => 't', 'Ţ' => 't',
    ];
    $text = strtr(strip_tags($text), $map);
    $text = strtolower($text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    return $text !== '' ? $text : 'sectiune';
}

/**
 * Format YYYY-MM-DD in Romanian readable format.
 */
function formatRomanianDate(string $isoDate): string
{
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $isoDate, $m)) {
        return $isoDate;
    }
    $months = [
        '01' => 'ian.', '02' => 'feb.', '03' => 'mar.', '04' => 'apr.',
        '05' => 'mai', '06' => 'iun.', '07' => 'iul.', '08' => 'aug.',
        '09' => 'sep.', '10' => 'oct.', '11' => 'nov.', '12' => 'dec.',
    ];
    $day = (int) $m[3];
    $month = $months[$m[2]] ?? $m[2];
    return sprintf('%d %s %s', $day, $month, $m[1]);
}

/**
 * Group label for sidebar (Month Year in Romanian).
 */
function formatRomanianMonthYear(string $isoDate): string
{
    if (!preg_match('/^(\d{4})-(\d{2})-\d{2}$/', $isoDate, $m)) {
        return 'Alte ședințe';
    }
    $months = [
        '01' => 'Ianuarie', '02' => 'Februarie', '03' => 'Martie', '04' => 'Aprilie',
        '05' => 'Mai', '06' => 'Iunie', '07' => 'Iulie', '08' => 'August',
        '09' => 'Septembrie', '10' => 'Octombrie', '11' => 'Noiembrie', '12' => 'Decembrie',
    ];
    return ($months[$m[2]] ?? $m[2]) . ' ' . $m[1];
}

/**
 * Deterministic color palette for speaker avatar pills.
 */
function speakerColor(string $name): string
{
    if (stripos($name, 'Vorbitor') === 0) {
        return '#d97706';
    }
    $palette = [
        '#2563eb', '#7c3aed', '#0891b2', '#059669',
        '#db2777', '#ea580c', '#4f46e5', '#0d9488',
        '#dc2626', '#65a30d',
    ];
    $hash = crc32(mb_strtolower(trim($name), 'UTF-8'));
    return $palette[abs($hash) % count($palette)];
}

/**
 * Compute 1-2 character initials from a speaker name.
 */
function speakerInitials(string $name): string
{
    $clean = preg_replace('/\([^)]*\)/', '', $name) ?? $name;
    $parts = preg_split('/\s+/', trim($clean)) ?: [];
    if (count($parts) >= 2) {
        return mb_strtoupper(mb_substr($parts[0], 0, 1, 'UTF-8') . mb_substr($parts[1], 0, 1, 'UTF-8'), 'UTF-8');
    }
    return mb_strtoupper(mb_substr($clean, 0, 2, 'UTF-8'), 'UTF-8');
}

/**
 * Parse first MM:SS timestamp to seconds for audio seeking.
 */
function parseTimestampSeconds(string $raw): ?int
{
    if (preg_match('/(\d{1,2}):(\d{2})(?::(\d{2}))?/', $raw, $m)) {
        if (isset($m[3]) && $m[3] !== '') {
            return ((int) $m[1]) * 3600 + ((int) $m[2]) * 60 + ((int) $m[3]);
        }
        return ((int) $m[1]) * 60 + ((int) $m[2]);
    }
    return null;
}

/**
 * Discover all meeting Markdown files under meetings/.
 *
 * @return array<int, array<string, mixed>>
 */
function discoverMeetings(): array
{
    if (!is_dir(MEETINGS_DIR)) {
        return [];
    }

    $meetings = [];
    $baseReal = realpath(MEETINGS_DIR);
    if ($baseReal === false) {
        return [];
    }

    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($baseReal, FilesystemIterator::SKIP_DOTS)
    );

    foreach ($iterator as $file) {
        if (!$file instanceof SplFileInfo || !$file->isFile()) {
            continue;
        }
        if (strtolower($file->getExtension()) !== 'md') {
            continue;
        }

        $fullPath = $file->getRealPath();
        if ($fullPath === false) {
            continue;
        }

        $relPath = ltrim(str_replace('\\', '/', substr($fullPath, strlen($baseReal))), '/');
        $slug = preg_replace('/\.md$/i', '', $relPath) ?? $relPath;
        $dirRel = dirname($relPath);
        $dirRel = ($dirRel === '.' || $dirRel === '') ? '' : $dirRel;

        $content = file_get_contents($fullPath);
        if ($content === false) {
            continue;
        }

        // Extract title from first H1
        $title = basename($slug);
        if (preg_match('/^#\s+(.+)$/m', $content, $tm)) {
            $title = trim($tm[1]);
        }

        // Extract date from folder or filename
        $date = '';
        if (preg_match('/(\d{4}-\d{2}-\d{2})/', $relPath, $dm)) {
            $date = $dm[1];
        } else {
            $date = date('Y-m-d', $file->getMTime());
        }

        // Extract participants preview
        $participants = '';
        if (preg_match('/^\-\s+\*\*Participanți[^:]*:\*\*\s*(.+)$/mu', $content, $pm)) {
            $participants = trim(strip_tags($pm[1]));
        }

        // Count rows in Sarcini și Termene Limită table
        $taskCount = 0;
        if (preg_match('/^##\s+Sarcini[^\r\n]*\r?\n(.*)/msu', $content, $sm)) {
            $lines = preg_split('/\r?\n/', $sm[1]) ?: [];
            $inTable = false;
            $rowIdx = 0;
            foreach ($lines as $line) {
                $trimmed = trim($line);
                if (str_starts_with($trimmed, '|') && str_ends_with($trimmed, '|')) {
                    $inTable = true;
                    $rowIdx++;
                    if ($rowIdx > 2) { // Skip header + separator
                        $taskCount++;
                    }
                } elseif ($inTable && $trimmed !== '') {
                    break;
                }
            }
        }

        // Find all sibling audio files if any
        $audioFiles = [];
        $audioExts = ['m4a', 'mp3', 'wav', 'ogg', 'webm', 'aac', 'mp4'];
        $dirFull = dirname($fullPath);
        $siblings = scandir($dirFull) ?: [];
        sort($siblings, SORT_NATURAL | SORT_FLAG_CASE);
        foreach ($siblings as $sib) {
            if ($sib === '.' || $sib === '..') {
                continue;
            }
            $ext = strtolower(pathinfo($sib, PATHINFO_EXTENSION));
            if (in_array($ext, $audioExts, true)) {
                $audioFiles[] = [
                    'name' => $sib,
                    'url' => 'meetings/' . ($dirRel !== '' ? $dirRel . '/' : '') . rawurlencode($sib),
                ];
            }
        }
        $audioRel = $audioFiles[0]['url'] ?? null;
        $audioName = $audioFiles[0]['name'] ?? null;

        $meetings[] = [
            'slug' => $slug,
            'relPath' => 'meetings/' . $relPath,
            'dirWeb' => 'meetings/' . ($dirRel !== '' ? $dirRel . '/' : ''),
            'fullPath' => $fullPath,
            'filename' => basename($relPath),
            'date' => $date,
            'dateFormatted' => formatRomanianDate($date),
            'monthGroup' => formatRomanianMonthYear($date),
            'title' => $title,
            'participants' => $participants,
            'taskCount' => $taskCount,
            'audioUrl' => $audioRel,
            'audioName' => $audioName,
            'audioFiles' => $audioFiles,
            'searchBlob' => mb_strtolower($title . ' ' . $date . ' ' . $participants . ' ' . $relPath, 'UTF-8'),
        ];
    }

    // Sort newest first, then filename descending
    usort($meetings, static function (array $a, array $b): int {
        $cmp = strcmp($b['date'], $a['date']);
        return $cmp !== 0 ? $cmp : strcmp($b['slug'], $a['slug']);
    });

    return $meetings;
}

/**
 * Render inline Markdown (bold, italic, inline code, links).
 */
function renderInline(string $text, string $baseDirWeb = ''): string
{
    // Protect inline code spans first
    $codePlaceholders = [];
    $text = preg_replace_callback('/`([^`]+)`/', static function (array $m) use (&$codePlaceholders): string {
        $key = "\x00CODE" . count($codePlaceholders) . "\x00";
        $codePlaceholders[$key] = '<code>' . e($m[1]) . '</code>';
        return $key;
    }, $text) ?? $text;

    // Escape remaining raw HTML
    $text = e($text);

    // Links: [label](url)
    $text = preg_replace_callback('/\[([^\]]+)\]\(([^)]+)\)/', static function (array $m) use ($baseDirWeb): string {
        $label = $m[1];
        $href = html_entity_decode($m[2], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $href = trim($href);

        // Allow safe http/https, anchors, or relative paths
        if (preg_match('#^(https?://|\#)#i', $href)) {
            $target = str_starts_with($href, '#') ? '' : ' target="_blank" rel="noopener noreferrer"';
            return '<a href="' . e($href) . '"' . $target . '>' . $label . '</a>';
        }
        if (preg_match('#^[a-z][a-z0-9+.-]*:#i', $href)) {
            // Block javascript:, data:, etc.
            return $label;
        }
        // Resolve relative link against the meeting folder
        $cleanRel = preg_replace('#^\./#', '', $href) ?? $href;
        $resolved = $baseDirWeb . $cleanRel;
        return '<a href="' . e($resolved) . '">' . $label . '</a>';
    }, $text) ?? $text;

    // Bold + italic ***text***
    $text = preg_replace('/\*\*\*([^*]+)\*\*\*/', '<strong><em>$1</em></strong>', $text) ?? $text;
    // Bold **text**
    $text = preg_replace('/\*\*([^*]+)\*\*/', '<strong>$1</strong>', $text) ?? $text;
    // Italic *text*
    $text = preg_replace('/(?<!\*)\*([^*]+)\*(?!\*)/', '<em>$1</em>', $text) ?? $text;

    // Restore inline code spans
    if ($codePlaceholders !== []) {
        $text = strtr($text, $codePlaceholders);
    }

    return $text;
}

/**
 * Parse a Markdown table row into trimmed cell strings.
 *
 * @return array<int, string>
 */
function splitTableRow(string $line): array
{
    $trimmed = trim($line);
    $trimmed = trim($trimmed, '|');
    $cells = explode('|', $trimmed);
    return array_map('trim', $cells);
}

/**
 * Render full Markdown document to HTML + extract Table of Contents headings.
 *
 * @return array{html: string, toc: array<int, array{level: int, id: string, text: string}>}
 */
function renderMarkdown(string $markdown, string $baseDirWeb = '', bool $hasAudio = false): array
{
    $lines = preg_split('/\r?\n/', $markdown) ?: [];
    $total = count($lines);
    $i = 0;
    $html = [];
    $toc = [];
    $usedIds = [];
    $inTasksSection = false;

    $uniqueId = static function (string $title) use (&$usedIds): string {
        $base = slugify($title);
        $id = $base;
        $n = 2;
        while (isset($usedIds[$id])) {
            $id = $base . '-' . $n;
            $n++;
        }
        $usedIds[$id] = true;
        return $id;
    };

    while ($i < $total) {
        $line = $lines[$i];
        $trimmed = trim($line);

        // Blank line
        if ($trimmed === '') {
            $i++;
            continue;
        }

        // Fenced code block ```
        if (str_starts_with($trimmed, '```')) {
            $lang = trim(substr($trimmed, 3));
            $codeLines = [];
            $i++;
            while ($i < $total && !str_starts_with(trim($lines[$i]), '```')) {
                $codeLines[] = $lines[$i];
                $i++;
            }
            $i++; // skip closing fence
            $langClass = $lang !== '' ? ' class="language-' . e($lang) . '"' : '';
            $html[] = '<pre><code' . $langClass . '>' . e(implode("\n", $codeLines)) . '</code></pre>';
            continue;
        }

        // Horizontal rule
        if (preg_match('/^(\-{3,}|\*{3,}|_{3,})$/', $trimmed)) {
            $html[] = '<hr>';
            $i++;
            continue;
        }

        // Headings # .. ####
        if (preg_match('/^(#{1,4})\s+(.+)$/', $trimmed, $hm)) {
            $level = strlen($hm[1]);
            $rawTitle = trim($hm[2]);
            $id = $uniqueId($rawTitle);
            if ($level === 2) {
                $inTasksSection = (stripos($rawTitle, 'Sarcini') !== false);
            }
            if ($level === 2 || $level === 3) {
                $toc[] = [
                    'level' => $level,
                    'id' => $id,
                    'text' => preg_replace('/\*+/', '', $rawTitle) ?? $rawTitle,
                ];
            }
            $html[] = sprintf('<h%d id="%s">%s</h%d>', $level, e($id), renderInline($rawTitle, $baseDirWeb), $level);
            $i++;
            continue;
        }

        // Blockquote
        if (str_starts_with($trimmed, '>')) {
            $bqLines = [];
            while ($i < $total && str_starts_with(trim($lines[$i]), '>')) {
                $bqLines[] = preg_replace('/^>\s?/', '', trim($lines[$i])) ?? '';
                $i++;
            }
            $html[] = '<blockquote><p>' . renderInline(implode(' ', $bqLines), $baseDirWeb) . '</p></blockquote>';
            continue;
        }

        // GFM Table
        if (
            str_starts_with($trimmed, '|')
            && $i + 1 < $total
            && preg_match('/^\|?[\s:\-]+\|[\s:\-\|]+$/', trim($lines[$i + 1]))
        ) {
            $headers = splitTableRow($lines[$i]);
            $i += 2; // skip header & separator
            $rows = [];
            while ($i < $total && str_starts_with(trim($lines[$i]), '|')) {
                $rows[] = splitTableRow($lines[$i]);
                $i++;
            }

            $isTasksTable = $inTasksSection && count($headers) >= 3;
            $people = [];

            if ($isTasksTable) {
                foreach ($rows as $r) {
                    $person = trim(strip_tags($r[0] ?? ''));
                    if ($person !== '') {
                        $people[$person] = ($people[$person] ?? 0) + 1;
                    }
                }
                if (count($people) > 1) {
                    $filterHtml = '<div class="task-filter-bar" data-task-filter>';
                    $filterHtml .= '<span class="task-filter-label">Filtrează după persoană:</span>';
                    $filterHtml .= '<button type="button" class="filter-pill active" data-person="all">Toți (' . count($rows) . ')</button>';
                    foreach ($people as $person => $cnt) {
                        $filterHtml .= '<button type="button" class="filter-pill" data-person="' . e($person) . '">' . e($person) . ' (' . $cnt . ')</button>';
                    }
                    $filterHtml .= '</div>';
                    $html[] = $filterHtml;
                }
            }

            $tableAttr = $isTasksTable ? ' data-tasks-table' : '';
            $t = '<div class="table-wrap"><table' . $tableAttr . '><thead><tr>';
            foreach ($headers as $h) {
                $t .= '<th>' . renderInline($h, $baseDirWeb) . '</th>';
            }
            $t .= '</tr></thead><tbody>';

            foreach ($rows as $r) {
                $personVal = trim(strip_tags($r[0] ?? ''));
                $trAttr = $isTasksTable ? ' data-person="' . e($personVal) . '"' : '';
                $t .= '<tr' . $trAttr . '>';
                foreach ($headers as $colIdx => $_) {
                    $cell = $r[$colIdx] ?? '';
                    $renderedCell = renderInline($cell, $baseDirWeb);
                    if ($isTasksTable && $colIdx === 0) {
                        $renderedCell = '<span class="person-tag">' . $renderedCell . '</span>';
                    } elseif ($isTasksTable && $colIdx === 2) {
                        $renderedCell = '<span class="deadline-tag">' . $renderedCell . '</span>';
                    }
                    $t .= '<td>' . $renderedCell . '</td>';
                }
                $t .= '</tr>';
            }
            $t .= '</tbody></table></div>';
            $html[] = $t;
            continue;
        }

        // Speaker Dialogue Block: **[Speaker Name]** *(01:28)*:
        if (preg_match('/^\*\*\[([^\]]+)\]\*\*\s*(?:\*\(([^)]+)\)\*)?\s*:?\s*(.*)$/', $trimmed, $sm)) {
            $speaker = trim($sm[1]);
            $timestamp = trim($sm[2]);
            $inlineBody = trim($sm[3]);
            $i++;

            $bodyBlocks = [];
            if ($inlineBody !== '') {
                $bodyBlocks[] = '<p>' . renderInline($inlineBody, $baseDirWeb) . '</p>';
            }

            // Collect following paragraphs or bullet lists belonging to this speaker until next blank+speaker/heading/hr
            while ($i < $total) {
                $nextTrim = trim($lines[$i]);
                if ($nextTrim === '') {
                    // Look ahead: if next non-empty line is a bullet list right after a speaker paragraph, continue inside speaker block
                    if ($i + 1 < $total && preg_match('/^[\-\*]\s+/', trim($lines[$i + 1]))) {
                        $i++;
                        continue;
                    }
                    break;
                }
                if (
                    str_starts_with($nextTrim, '#')
                    || preg_match('/^\*\*\[([^\]]+)\]\*\*/', $nextTrim)
                    || preg_match('/^(\-{3,}|\*{3,}|_{3,})$/', $nextTrim)
                    || str_starts_with($nextTrim, '|')
                ) {
                    break;
                }
                if (preg_match('/^[\-\*]\s+(.+)$/', $nextTrim)) {
                    $ulItems = [];
                    while ($i < $total && preg_match('/^[\-\*]\s+(.+)$/', trim($lines[$i]), $lm)) {
                        $ulItems[] = '<li>' . renderInline($lm[1], $baseDirWeb) . '</li>';
                        $i++;
                    }
                    $bodyBlocks[] = '<ul>' . implode('', $ulItems) . '</ul>';
                    continue;
                }
                $pLines = [];
                while (
                    $i < $total
                    && trim($lines[$i]) !== ''
                    && !preg_match('/^[\-\*]\s+/', trim($lines[$i]))
                    && !str_starts_with(trim($lines[$i]), '#')
                    && !preg_match('/^\*\*\[([^\]]+)\]\*\*/', trim($lines[$i]))
                ) {
                    $pLines[] = trim($lines[$i]);
                    $i++;
                }
                if ($pLines !== []) {
                    $bodyBlocks[] = '<p>' . renderInline(implode(' ', $pLines), $baseDirWeb) . '</p>';
                }
            }

            $isUnknown = stripos($speaker, 'Vorbitor') === 0 || stripos($speaker, 'de confirmat') !== false;
            $color = speakerColor($speaker);
            $initials = speakerInitials($speaker);

            $chipHtml = '';
            if ($timestamp !== '') {
                $seconds = parseTimestampSeconds($timestamp);
                if ($hasAudio && $seconds !== null) {
                    $chipHtml = sprintf(
                        '<button type="button" class="timestamp-chip" data-seek="%d" title="Sari la %s în înregistrare">&#9654; %s</button>',
                        $seconds,
                        e($timestamp),
                        e($timestamp)
                    );
                } else {
                    $chipHtml = '<span class="timestamp-chip">' . e($timestamp) . '</span>';
                }
            }

            $blockClass = 'speaker-block' . ($isUnknown ? ' is-unknown' : '');
            $html[] = '<div class="' . $blockClass . '">'
                . '<div class="speaker-header">'
                . '<span class="speaker-avatar" style="background:' . e($color) . '">' . e($initials) . '</span>'
                . '<span class="speaker-name">' . e($speaker) . '</span>'
                . $chipHtml
                . '</div>'
                . '<div class="speaker-body">' . implode('', $bodyBlocks) . '</div>'
                . '</div>';
            continue;
        }

        // Unordered list
        if (preg_match('/^[\-\*]\s+/', $trimmed)) {
            $items = [];
            while ($i < $total && preg_match('/^(\s*)[\-\*]\s+(.+)$/', $lines[$i], $lm)) {
                $items[] = '<li>' . renderInline(trim($lm[2]), $baseDirWeb) . '</li>';
                $i++;
            }
            $html[] = '<ul>' . implode('', $items) . '</ul>';
            continue;
        }

        // Ordered list
        if (preg_match('/^\d+\.\s+/', $trimmed)) {
            $items = [];
            while ($i < $total && preg_match('/^\s*\d+\.\s+(.+)$/', $lines[$i], $lm)) {
                $items[] = '<li>' . renderInline(trim($lm[1]), $baseDirWeb) . '</li>';
                $i++;
            }
            $html[] = '<ol>' . implode('', $items) . '</ol>';
            continue;
        }

        // Regular paragraph
        $pLines = [];
        while (
            $i < $total
            && trim($lines[$i]) !== ''
            && !str_starts_with(trim($lines[$i]), '#')
            && !str_starts_with(trim($lines[$i]), '```')
            && !str_starts_with(trim($lines[$i]), '>')
            && !str_starts_with(trim($lines[$i]), '|')
            && !preg_match('/^(\-{3,}|\*{3,}|_{3,})$/', trim($lines[$i]))
            && !preg_match('/^[\-\*]\s+/', trim($lines[$i]))
            && !preg_match('/^\d+\.\s+/', trim($lines[$i]))
            && !preg_match('/^\*\*\[([^\]]+)\]\*\*/', trim($lines[$i]))
        ) {
            $pLines[] = trim($lines[$i]);
            $i++;
        }
        if ($pLines !== []) {
            $html[] = '<p>' . renderInline(implode(' ', $pLines), $baseDirWeb) . '</p>';
        } else {
            $i++;
        }
    }

    return [
        'html' => implode("\n", $html),
        'toc' => $toc,
    ];
}

// --- Request Routing ---
$meetings = discoverMeetings();
$meetingsBySlug = [];
foreach ($meetings as $m) {
    $meetingsBySlug[$m['slug']] = $m;
}

// Group meetings by month/year for sidebar
$groupedMeetings = [];
foreach ($meetings as $m) {
    $groupedMeetings[$m['monthGroup']][] = $m;
}

$requestedPage = isset($_GET['page']) && is_string($_GET['page']) ? trim($_GET['page']) : '';
$requestedSlug = isset($_GET['m']) && is_string($_GET['m']) ? trim($_GET['m']) : '';

$viewMode = 'meeting'; // 'meeting' | 'speakers' | 'home' | 'not_found'
$currentMeeting = null;
$pageTitle = 'Transcript TAK — Wiki Ședințe';
$rendered = ['html' => '', 'toc' => []];

if ($requestedPage === 'speakers' && is_file(SPEAKERS_FILE)) {
    $viewMode = 'speakers';
    $pageTitle = 'Participanți cunoscuți — Transcript TAK';
    $md = file_get_contents(SPEAKERS_FILE) ?: '';
    $rendered = renderMarkdown($md, '', false);
} elseif ($requestedPage === 'index') {
    $viewMode = 'home';
    $pageTitle = 'Toate ședințele — Transcript TAK';
} elseif ($requestedSlug !== '') {
    if (isset($meetingsBySlug[$requestedSlug])) {
        $currentMeeting = $meetingsBySlug[$requestedSlug];
        $pageTitle = $currentMeeting['title'] . ' — Transcript TAK';
        $md = file_get_contents($currentMeeting['fullPath']) ?: '';
        $rendered = renderMarkdown($md, $currentMeeting['dirWeb'], $currentMeeting['audioUrl'] !== null);
    } else {
        $viewMode = 'not_found';
        http_response_code(404);
        $pageTitle = 'Ședință negăsită — Transcript TAK';
    }
} elseif ($meetings !== []) {
    // Default to latest meeting for instant reading
    $currentMeeting = $meetings[0];
    $pageTitle = $currentMeeting['title'] . ' — Transcript TAK';
    $md = file_get_contents($currentMeeting['fullPath']) ?: '';
    $rendered = renderMarkdown($md, $currentMeeting['dirWeb'], $currentMeeting['audioUrl'] !== null);
} else {
    $viewMode = 'home';
}

$hasTasksAnchor = false;
foreach ($rendered['toc'] as $item) {
    if (stripos($item['text'], 'Sarcini') !== false) {
        $hasTasksAnchor = $item['id'];
        break;
    }
}
?>
<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= e($pageTitle) ?></title>
  <link rel="stylesheet" href="styles.css">
  <script>
    (function () {
      var saved = localStorage.getItem('stenograma_theme');
      if (saved === 'dark' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    })();
  </script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-left">
      <button type="button" class="menu-btn" id="menuToggle" aria-label="Deschide meniul ședințelor">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>
      <a href="index.php?page=index" class="brand">
        <span class="brand-mark">T</span>
        <span>Transcript TAK</span>
      </a>
      <div class="breadcrumbs">
        <span class="sep">/</span>
        <?php if ($viewMode === 'meeting' && $currentMeeting !== null): ?>
          <span><?= e($currentMeeting['date']) ?></span>
          <span class="sep">/</span>
          <span><?= e($currentMeeting['filename']) ?></span>
        <?php elseif ($viewMode === 'speakers'): ?>
          <span>Participanți</span>
        <?php elseif ($viewMode === 'home'): ?>
          <span>Toate ședințele (<?= count($meetings) ?>)</span>
        <?php else: ?>
          <span>404</span>
        <?php endif; ?>
      </div>
    </div>

    <div class="topbar-actions">
      <?php if ($hasTasksAnchor !== false): ?>
        <a href="#<?= e((string) $hasTasksAnchor) ?>" class="btn btn-primary">Sarcini</a>
      <?php endif; ?>
      <button type="button" class="btn" id="printBtn" title="Tipărește sau salvează PDF">Tipărește</button>
      <button type="button" class="btn" id="themeToggle" title="Schimbă tema lumină/întunecat" aria-label="Schimbă tema">
        <span id="themeIcon">&#9790;</span>
      </button>
    </div>
  </header>

  <div class="sidebar-backdrop" id="sidebarBackdrop"></div>

  <div class="layout">
    <aside class="sidebar" id="sidebar" aria-label="Navigare ședințe">
      <div class="sidebar-search">
        <svg class="search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="search" id="meetingFilter" placeholder="Caută după dată, titlu, nume..." autocomplete="off">
      </div>

      <div class="nav-section-title">
        <span>Wiki</span>
      </div>
      <ul class="nav-list">
        <li class="nav-item">
          <a href="index.php?page=index" class="<?= $viewMode === 'home' ? 'active' : '' ?>">
            <div class="nav-item-top">
              <span class="nav-title">Toate ședințele</span>
              <span class="nav-badge"><?= count($meetings) ?></span>
            </div>
          </a>
        </li>
        <?php if (is_file(SPEAKERS_FILE)): ?>
          <li class="nav-item">
            <a href="index.php?page=speakers" class="<?= $viewMode === 'speakers' ? 'active' : '' ?>">
              <div class="nav-item-top">
                <span class="nav-title">Participanți (Speakers)</span>
              </div>
            </a>
          </li>
        <?php endif; ?>
      </ul>

      <div class="sidebar-divider"></div>

      <div class="nav-section-title">
        <span>Ședințe pe date</span>
      </div>

      <?php if ($meetings === []): ?>
        <p class="sidebar-empty">Nu există încă transcripturi în <code>meetings/</code>.</p>
      <?php else: ?>
        <div id="meetingsNav">
          <?php foreach ($groupedMeetings as $groupLabel => $groupItems): ?>
            <div class="nav-group" data-nav-group>
              <div class="nav-group-label"><?= e($groupLabel) ?></div>
              <ul class="nav-list">
                <?php foreach ($groupItems as $item): ?>
                  <?php $isActive = ($viewMode === 'meeting' && $currentMeeting !== null && $currentMeeting['slug'] === $item['slug']); ?>
                  <li class="nav-item" data-search="<?= e($item['searchBlob']) ?>">
                    <a href="index.php?m=<?= rawurlencode($item['slug']) ?>" class="<?= $isActive ? 'active' : '' ?>">
                      <div class="nav-item-top">
                        <span class="nav-date"><?= e($item['dateFormatted']) ?></span>
                        <?php if ($item['taskCount'] > 0): ?>
                          <span class="nav-badge"><?= (int) $item['taskCount'] ?> sarcini</span>
                        <?php endif; ?>
                      </div>
                      <div class="nav-title"><?= e($item['title']) ?></div>
                      <?php if ($item['participants'] !== ''): ?>
                        <div class="nav-meta"><?= e($item['participants']) ?></div>
                      <?php endif; ?>
                    </a>
                  </li>
                <?php endforeach; ?>
              </ul>
            </div>
          <?php endforeach; ?>
        </div>
        <p class="sidebar-empty" id="noFilterMatch" style="display:none;">Nicio ședință nu corespunde căutării.</p>
      <?php endif; ?>
    </aside>

    <main class="content-wrap">
      <article class="wiki-card">
        <?php if ($viewMode === 'meeting' && $currentMeeting !== null): ?>
          <?php if (!empty($currentMeeting['audioFiles'])): ?>
            <div class="audio-bar">
              <?php foreach ($currentMeeting['audioFiles'] as $idx => $af): ?>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;width:100%;">
                  <div class="audio-label">
                    <span>&#127911; <?= count($currentMeeting['audioFiles']) > 1 ? 'Partea ' . ($idx + 1) . ':' : 'Înregistrare:' ?></span>
                    <span><?= e((string) $af['name']) ?></span>
                  </div>
                  <audio <?= $idx === 0 ? 'id="meetingAudio"' : '' ?> controls preload="metadata" src="<?= e((string) $af['url']) ?>"></audio>
                </div>
              <?php endforeach; ?>
              <div class="audio-hint">Sfat: apasă pe orice marcaj de timp (ex. <code>01:28</code>) din transcript pentru a sări direct în înregistrarea principală.</div>
            </div>
          <?php endif; ?>

          <div class="markdown-body">
            <?= $rendered['html'] ?>
          </div>

        <?php elseif ($viewMode === 'speakers'): ?>
          <div class="markdown-body">
            <?= $rendered['html'] ?>
          </div>

        <?php elseif ($viewMode === 'home'): ?>
          <div class="markdown-body">
            <h1>Arhivă Transcript TAK</h1>
            <p>Selectează o ședință din lista de mai jos sau din meniul din stânga pentru a citi transcriptul complet, deciziile luate și tabelul de sarcini pe persoană.</p>
          </div>
          <?php if ($meetings === []): ?>
            <p style="color: var(--text-muted);">Nu a fost găsit niciun fișier <code>.md</code> în folderul <code>meetings/</code>.</p>
          <?php else: ?>
            <div class="wiki-grid">
              <?php foreach ($meetings as $item): ?>
                <a class="meeting-tile" href="index.php?m=<?= rawurlencode($item['slug']) ?>">
                  <div class="tile-date"><?= e($item['dateFormatted']) ?> (<?= e($item['date']) ?>)</div>
                  <div class="tile-title"><?= e($item['title']) ?></div>
                  <?php if ($item['participants'] !== ''): ?>
                    <div class="tile-meta"><strong>Participanți:</strong> <?= e($item['participants']) ?></div>
                  <?php endif; ?>
                  <div class="tile-meta">
                    <?= (int) $item['taskCount'] ?> sarcini<?= $item['audioUrl'] !== null ? ' · Audio disponibil' : '' ?>
                  </div>
                </a>
              <?php endforeach; ?>
            </div>
          <?php endif; ?>

        <?php else: ?>
          <div class="markdown-body">
            <h1>Ședința nu a fost găsită</h1>
            <p>Fișierul solicitat nu există în arhivă. Alege o ședință din meniul lateral sau revino la <a href="index.php?page=index">lista tuturor ședințelor</a>.</p>
          </div>
        <?php endif; ?>
      </article>
    </main>

    <aside class="toc" aria-label="Cuprins pagină">
      <?php if ($rendered['toc'] !== []): ?>
        <div class="toc-title">Pe această pagină</div>
        <ul class="toc-list" id="tocList">
          <?php foreach ($rendered['toc'] as $h): ?>
            <li class="toc-h<?= (int) $h['level'] ?>">
              <a href="#<?= e($h['id']) ?>"><?= e($h['text']) ?></a>
            </li>
          <?php endforeach; ?>
        </ul>
      <?php endif; ?>
    </aside>
  </div>

  <script>
    (function () {
      // Mobile sidebar toggle
      var menuToggle = document.getElementById('menuToggle');
      var backdrop = document.getElementById('sidebarBackdrop');
      function closeMenu() { document.body.classList.remove('sidebar-open'); }
      if (menuToggle) {
        menuToggle.addEventListener('click', function () {
          document.body.classList.toggle('sidebar-open');
        });
      }
      if (backdrop) {
        backdrop.addEventListener('click', closeMenu);
      }

      // Theme toggle
      var themeBtn = document.getElementById('themeToggle');
      var themeIcon = document.getElementById('themeIcon');
      function syncThemeIcon() {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (themeIcon) themeIcon.innerHTML = isDark ? '&#9728;' : '&#9790;';
      }
      syncThemeIcon();
      if (themeBtn) {
        themeBtn.addEventListener('click', function () {
          var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
          if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('stenograma_theme', 'light');
          } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('stenograma_theme', 'dark');
          }
          syncThemeIcon();
        });
      }

      // Print button
      var printBtn = document.getElementById('printBtn');
      if (printBtn) {
        printBtn.addEventListener('click', function () { window.print(); });
      }

      // Sidebar search filter
      var filterInput = document.getElementById('meetingFilter');
      var noMatch = document.getElementById('noFilterMatch');
      if (filterInput) {
        filterInput.addEventListener('input', function () {
          var q = filterInput.value.trim().toLowerCase();
          var visibleTotal = 0;
          document.querySelectorAll('#meetingsNav [data-nav-group]').forEach(function (group) {
            var groupVisible = 0;
            group.querySelectorAll('li[data-search]').forEach(function (li) {
              var hay = li.getAttribute('data-search') || '';
              var show = q === '' || hay.indexOf(q) !== -1;
              li.style.display = show ? '' : 'none';
              if (show) { groupVisible++; visibleTotal++; }
            });
            group.style.display = groupVisible > 0 ? '' : 'none';
          });
          if (noMatch) {
            noMatch.style.display = visibleTotal === 0 ? '' : 'none';
          }
        });
      }

      // Clickable timestamps -> jump audio player
      var audio = document.getElementById('meetingAudio');
      if (audio) {
        document.querySelectorAll('[data-seek]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var sec = parseInt(btn.getAttribute('data-seek') || '0', 10);
            if (!isNaN(sec)) {
              audio.currentTime = sec;
              audio.play().catch(function () {});
              audio.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });
        });
      }

      // Filter tasks table by person
      document.querySelectorAll('[data-task-filter]').forEach(function (bar) {
        var wrap = bar.nextElementSibling;
        if (!wrap) return;
        var table = wrap.querySelector('[data-tasks-table]');
        if (!table) return;
        var rows = table.querySelectorAll('tbody tr');
        bar.querySelectorAll('.filter-pill').forEach(function (pill) {
          pill.addEventListener('click', function () {
            bar.querySelectorAll('.filter-pill').forEach(function (p) { p.classList.remove('active'); });
            pill.classList.add('active');
            var target = pill.getAttribute('data-person');
            rows.forEach(function (row) {
              var rp = row.getAttribute('data-person');
              row.style.display = (target === 'all' || rp === target) ? '' : 'none';
            });
          });
        });
      });

      // Active TOC highlight on scroll
      var tocLinks = Array.prototype.slice.call(document.querySelectorAll('#tocList a'));
      if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
        var linkById = {};
        tocLinks.forEach(function (a) {
          var id = (a.getAttribute('href') || '').replace(/^#/, '');
          if (id) linkById[id] = a;
        });
        var observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && linkById[entry.target.id]) {
              tocLinks.forEach(function (a) { a.classList.remove('active'); });
              linkById[entry.target.id].classList.add('active');
            }
          });
        }, { rootMargin: '-70px 0px -70% 0px', threshold: 0.1 });

        Object.keys(linkById).forEach(function (id) {
          var el = document.getElementById(id);
          if (el) observer.observe(el);
        });
      }
    })();
  </script>
</body>
</html>
