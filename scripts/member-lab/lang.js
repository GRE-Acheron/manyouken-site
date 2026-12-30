const data={
ja:'日本語|会員証|ポイント残高|お会計の際にご提示ください|ポイント履歴|ご利用|プレゼント|特典交換|調整|取り消し|会員証を受け取る|このページをブックマークしてください|会員証については店頭でお尋ねください|更新|履歴はありません|体験版',
en:'English|Membership|Points balance|Show this code at checkout|Points history|Purchase|Gift|Reward|Adjustment|Reversal|Claim your card|Bookmark this page to keep your card|Please ask for assistance at the counter|Refresh|No activity yet|Demo',
'zh-CN':'简体中文|会员卡|可用积分|结账时请出示此码|积分记录|消费|赠点|兑换|调整|撤回|领取会员卡|请收藏本页，方便下次出示|请到收银台咨询领卡或补卡|刷新|暂无记录|试用版',
'zh-TW':'繁體中文|會員卡|可用點數|結帳時請出示此碼|點數紀錄|消費|贈點|兌換|調整|撤回|領取會員卡|請將此頁加入書籤|請至櫃檯洽詢領卡或補卡|重新整理|尚無紀錄|試用版',
ko:'한국어|회원 카드|보유 포인트|결제 시 이 코드를 보여 주세요|포인트 내역|구매|선물|교환|조정|취소|회원 카드 받기|이 페이지를 즐겨찾기에 추가해 주세요|카운터에 문의해 주세요|새로고침|내역이 없습니다|체험판',
de:'Deutsch|Mitgliedskarte|Punktestand|Bitte an der Kasse vorzeigen|Punkteverlauf|Einkauf|Geschenk|Einlösung|Korrektur|Storno|Karte abholen|Diese Seite als Lesezeichen speichern|Bitte wenden Sie sich an die Kasse|Aktualisieren|Noch keine Einträge|Demo',
fr:'Français|Carte de fidélité|Solde de points|Présentez ce code à la caisse|Historique des points|Achat|Cadeau|Échange|Ajustement|Annulation|Obtenir ma carte|Ajoutez cette page à vos favoris|Veuillez vous adresser à la caisse|Actualiser|Aucune opération|Démo',
es:'Español|Tarjeta de socio|Saldo de puntos|Muestre este código en caja|Historial de puntos|Compra|Regalo|Canje|Ajuste|Anulación|Obtener mi tarjeta|Guarde esta página en favoritos|Consulte en caja|Actualizar|Sin movimientos|Demostración',
ru:'Русский|Карта гостя|Баланс баллов|Покажите код на кассе|История баллов|Покупка|Подарок|Обмен|Корректировка|Отмена|Получить карту|Добавьте страницу в закладки|Обратитесь на кассу|Обновить|Операций пока нет|Демоверсия'
};
export const langs=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.split('|')]));
