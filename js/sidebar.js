/**
 * 万葉軒 - 侧栏控制
 * v2: 纯 MPA 架构，所有导航通过 href 跳转
 */

function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const toggle = document.getElementById('sidebar-toggle');
  if (!sidebar || !toggle) return;

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  // 点击侧栏外部关闭
  document.addEventListener('click', (e) => {
    if (sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) &&
        !toggle.contains(e.target)) {
      sidebar.classList.remove('open');
    }
  });

  // 点击导航项后关闭侧栏
  document.querySelectorAll('.sidebar-nav-item').forEach(item => {
    item.addEventListener('click', () => {
      sidebar.classList.remove('open');
    });
  });
}
