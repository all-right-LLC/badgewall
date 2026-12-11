<!--
  Svelte／SvelteKit 元件：資料在 +layout.server.js 或 +page.server.js 的 load 裡用 getWallHtml 抓好，
  再傳進來：<Badgewall html={data.badges} />。這樣在伺服器端就輸出，爬蟲看得到連結。
-->
<script>
	/** getWallHtml() 回傳的 HTML */
	export let html = "";
	/** 外層 div 的 class */
	let className = "";
	export { className as class };
</script>

{#if html}
	<div class={className}>{@html html}</div>
{/if}
