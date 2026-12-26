<?php
/* آزمون وارد کردن در ووکامرس واقعی. فقط روی یک وردپرس آزمایشی محلی، چون همهٔ محصول‌های آن را پاک می‌کند.

   php shop.php <پوشهٔ وردپرس> prep  <fa|ar> <نشانی>          زبان فروشگاه، پاک کردن، و ساختن محصول‌هایی که مشتری گفته از قبل دارد
   php shop.php <پوشهٔ وردپرس> check <fa|ar> <پوشهٔ zip>      پس از وارد کردن دو فایل با shop.js: هر خانهٔ CSV با پایگاه دادهٔ سایت
   php shop.php <پوشهٔ وردپرس> dress <fa|ar>                  کاری که مشتری می‌کند: شکل، متن جایگزین، انتشار. قیمتی گذاشته نمی‌شود
*/
[, $root, $do, $lang] = $argv; $x = $argv[4] ?? ''; $here = dirname(__DIR__);
$url = $x && $do === 'prep' ? $x : 'http://localhost'; $_SERVER += ['HTTP_HOST' => preg_replace('#^https?://#', '', $url), 'REQUEST_URI' => '/wp-admin/', 'SERVER_NAME' => 'localhost', 'SERVER_PROTOCOL' => 'HTTP/1.1'];
define('WP_ADMIN', true); require "$root/wp-load.php"; foreach (['admin', 'image', 'media', 'file'] as $f) require_once ABSPATH . "wp-admin/includes/$f.php"; wp_set_current_user(1);
$order = json_decode(file_get_contents("$here/$lang/order.json"), true); $have = array_values(array_filter($order['products'], fn($p) => !empty($p['exists'])));
$ids = fn() => get_posts(['post_type' => ['product', 'product_variation'], 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids']);

function picture($file, $id, $alt) {
    $tmp = wp_tempnam($file); copy($file, $tmp); $a = media_handle_sideload(['name' => basename($file), 'tmp_name' => $tmp], $id);
    if (is_wp_error($a)) exit($a->get_error_message() . "\n"); update_post_meta($a, '_wp_attachment_image_alt', $alt); return $a;
}
function rows($file) {
    $h = fopen($file, 'r'); fread($h, 3); $head = fgetcsv($h, 0, ',', '"', ''); $out = [];
    while ($r = fgetcsv($h, 0, ',', '"', '')) $out[] = array_combine($head, $r); return $out;
}
const OLD_PRICE = '1000';        // فقط برای دیدن این که وارد کردن، قیمت را عوض نمی‌کند؛ پیش از عکس گرفتن برداشته می‌شود
$old = ['fa' => 'نام قدیمی ', 'ar' => 'اسم قديم '][$lang];

if ($do === 'prep') {
    foreach (['WPLANG' => $lang === 'fa' ? 'fa_IR' : 'ar', 'siteurl' => $url, 'home' => $url, 'blogname' => ['fa' => 'فروشگاه نمونهٔ ابزار قهوه', 'ar' => 'متجر نموذجي لأدوات القهوة'][$lang], 'blogdescription' => '', 'woocommerce_default_country' => $lang === 'fa' ? 'IR:THR' : 'AE',
              'woocommerce_currency' => $lang === 'fa' ? 'IRT' : 'AED', 'woocommerce_price_num_decimals' => 0, 'woocommerce_currency_pos' => 'right_space', 'woocommerce_coming_soon' => 'no', 'woocommerce_store_pages_only' => 'no', 'woocommerce_onboarding_profile' => ['skipped' => true], 'woocommerce_task_list_hidden' => 'yes'] as $k => $v) update_option($k, $v);
    foreach ($ids() as $id) wp_delete_post($id, true);
    foreach (get_posts(['post_type' => 'attachment', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids']) as $id) wp_delete_attachment($id, true);
    foreach (['product_cat', 'product_tag'] as $t) foreach (get_terms(['taxonomy' => $t, 'hide_empty' => false, 'fields' => 'ids']) as $id) wp_delete_term($id, $t);
    foreach ($have as $p) {
        $q = new WC_Product_Simple(); $q->set_sku($p['sku']); $q->set_name($old . $p['sku']); $q->set_description($old); $q->set_short_description($old); $q->set_regular_price(OLD_PRICE); $q->set_status('publish'); $id = $q->save();
        // دسته‌ای که فروشگاه از قبل دارد؛ وارد کردن نباید یکی دیگر با همین نام بسازد
        $top = term_exists($order['label'], 'product_cat') ?: wp_insert_term($order['label'], 'product_cat'); $c = term_exists($p['cat'], 'product_cat', $top['term_id']) ?: wp_insert_term($p['cat'], 'product_cat', ['parent' => $top['term_id']]);
        $q->set_category_ids([(int) $c['term_id']]); $q->set_image_id(picture("$here/$lang/img/{$p['sku']}.jpg", $id, $p['alts'][0])); $q->save();
    }
    update_user_meta(1, 'manageedit-productcolumnshidden', ['rank_math_seo_details', 'rank_math_title', 'rank_math_description', 'featured', 'date', 'global_unique_id', 'taxonomy-product_brand']);
    $of = fn($f) => get_plugin_data(WP_PLUGIN_DIR . "/$f", false, false)['Version'];
    echo "وردپرس {$GLOBALS['wp_version']}، ووکامرس " . $of('woocommerce/woocommerce.php') . '، افزونهٔ سئو: ' . (is_plugin_active('seo-by-rank-math/rank-math.php') ? 'Rank Math ' . $of('seo-by-rank-math/rank-math.php') : 'هیچ') . '، زبان ' . get_option('WPLANG') . "\n";
    echo 'پیش از وارد کردن: ' . count($ids()) . " محصول، منتشرشده، با شکل و قیمت و متن قدیمی\n";
}

if ($do === 'check') {
    $bad = []; $cells = 0; $say = function ($sku, $what, $a, $b) use (&$bad, &$cells) { $cells++; if ($a !== $b) $bad[] = "{$sku}، {$what}:\n    فایل: " . mb_substr($a, 0, 160) . "\n    سایت: " . mb_substr($b, 0, 160); };
    $path = fn($q) => implode(', ', array_map(fn($t) => trim(strip_tags(html_entity_decode(get_term_parents_list($t, 'product_cat', ['separator' => ' > ', 'link' => false, 'inclusive' => true]))), ' >'), $q->get_category_ids()));
    $plain = fn($s) => trim(str_replace("\r\n", "\n", $s));
    foreach (['products.csv' => 'draft', 'products-update.csv' => 'publish'] as $f => $state) foreach (rows("$x/$f") as $r) {
        $q = wc_get_product(wc_get_product_id_by_sku($r['SKU'])); if (!$q) { $bad[] = "{$r['SKU']} در سایت نیست"; continue; }
        $say($r['SKU'], 'نام', $plain($r['Name']), $plain($q->get_name('edit'))); $say($r['SKU'], 'توضیح کوتاه', $plain($r['Short description']), $plain($q->get_short_description('edit'))); $say($r['SKU'], 'توضیح', $plain($r['Description']), $plain($q->get_description('edit')));
        $say($r['SKU'], 'وضع انتشار', $state, $q->get_status());
        foreach ($r as $k => $v) if (str_starts_with($k, 'Meta: ')) $say($r['SKU'], $k, $v, (string) $q->get_meta(substr($k, 6)));
        if ($state === 'publish') { $say($r['SKU'], 'قیمت پیشین', OLD_PRICE, $q->get_regular_price()); $say($r['SKU'], 'شکل پیشین', 'هست', $q->get_image_id() ? 'هست' : 'نیست'); $say($r['SKU'], 'دستهٔ پیشین', $order['label'] . ' > ' . array_column($order['products'], 'cat', 'sku')[$r['SKU']], $path($q)); continue; }
        $say($r['SKU'], 'قیمت خالی', '', $q->get_regular_price());
        $say($r['SKU'], 'دسته', $r['Categories'], $path($q));
        $a = array_map('trim', explode(',', $r['Tags'])); $b = wp_get_post_terms($q->get_id(), 'product_tag', ['fields' => 'names']); sort($a); sort($b); $say($r['SKU'], 'برچسب‌ها', implode('، ', $a), implode('، ', $b));
        $want = []; for ($i = 1; isset($r["Attribute $i name"]); $i++) if ($r["Attribute $i name"] !== '') $want[] = $r["Attribute $i name"] . ': ' . $r["Attribute $i value(s)"];
        $say($r['SKU'], 'ویژگی‌ها', implode(' | ', $want), implode(' | ', array_map(fn($t) => $t->get_name() . ': ' . implode(', ', $t->get_options()), $q->get_attributes())));
    }
    $say('سایت', 'شمار دسته‌ها، بی تکرار', (string) (1 + count(array_unique(array_column($order['products'], 'cat')))), (string) count(array_diff(get_terms(['taxonomy' => 'product_cat', 'hide_empty' => false, 'fields' => 'ids']), [(int) get_option('default_product_cat')])));
    foreach ($order['categories'] ?? [] as $c) {
        $d = get_term_by('name', $c['name'], 'product_cat')->description; $n = fn($h, $tag) => substr_count($h, "<$tag");
        $words = fn($h) => preg_replace('/\s+/u', ' ', trim(html_entity_decode(strip_tags(str_replace('<', ' <', $h)))));
        $flat = fn($b) => implode(' ', array_map(fn($y) => is_array($y) ? implode(' ', $y) : $y, array_slice($b, 1))); $li = array_sum(array_map(fn($b) => in_array($b[0], ['ul', 'ol']) ? count($b[1]) : 0, $c['text'])); $of = array_count_values(array_column($c['text'], 0));
        $say($c['name'], 'متن دسته: تیتر، بند، سطر فهرست', "{$of['h3']} · {$of['p']} · $li", implode(' · ', [$n($d, 'h3'), $n($d, 'p>'), $n($d, 'li>')])); $say($c['name'], 'متن دسته، واژه به واژه', $words(implode(' ', array_map($flat, $c['text']))), $words($d));
    }
    $st = array_count_values(array_map(fn($id) => get_post_status($id), $ids())); $new = count(rows("$x/products.csv")); $upd = count(rows("$x/products-update.csv"));
    if ($st != ['draft' => $new, 'publish' => $upd]) $bad[] = 'شمار محصول‌ها: ' . json_encode($st);
    echo $bad ? '✗ ' . count($bad) . " فرق\n" . implode("\n", array_slice($bad, 0, 6)) . "\n" : "پس از وارد کردن: $new محصول تازه (پیش‌نویس، بی قیمت) و $upd محصول قبلی که فقط متنشان عوض شد؛ قیمت، شکل و انتشارشان سر جایش است\nهر $cells خانه با فایل یکی است: نام، توضیح کوتاه، توضیح کامل، دسته، برچسب، ویژگی‌ها، عنوان و توضیح گوگل\n";
    exit($bad ? 1 : 0);
}

if ($do === 'dress') {
    $links = [];
    foreach ($order['products'] as $p) {
        $q = wc_get_product(wc_get_product_id_by_sku($p['sku'])); if (!$q->get_image_id()) $q->set_image_id(picture("$here/$lang/img/{$p['sku']}.jpg", $q->get_id(), $p['alts'][0]));
        $q->set_regular_price(''); $q->set_status('publish'); $q->save(); $links[$p['sku']] = get_permalink($q->get_id());
    }
    // فهرست بالای سایت: دسته‌ها
    $nav = ''; $cat = fn($n) => get_term_by('name', $n, 'product_cat'); $all = array_unique(array_column($order['products'], 'cat'));
    foreach ($all as $n) $nav .= '<!-- wp:navigation-link ' . json_encode(['label' => $n, 'url' => get_term_link($cat($n))], JSON_UNESCAPED_UNICODE) . ' /-->';
    foreach (get_posts(['post_type' => 'wp_navigation', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids']) as $id) wp_delete_post($id, true);
    wp_insert_post(['post_type' => 'wp_navigation', 'post_status' => 'publish', 'post_title' => 'menu', 'post_content' => wp_slash($nav)]);
    wp_update_post(['ID' => wc_get_page_id('shop'), 'post_title' => ['fa' => 'همهٔ محصول‌ها', 'ar' => 'كل المنتجات'][$lang]]); update_option('woocommerce_catalog_columns', 5); update_option('woocommerce_default_catalog_orderby', 'menu_order');
    foreach ($order['products'] as $i => $p) wp_update_post(['ID' => wc_get_product_id_by_sku($p['sku']), 'menu_order' => $i]);
    echo json_encode(['shop' => get_permalink(wc_get_page_id('shop')), 'category' => get_term_link($cat($all[0])), 'products' => $links], JSON_UNESCAPED_SLASHES);
}
