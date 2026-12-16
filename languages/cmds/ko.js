// 중앙 명령 언어 설정 (Goat-Bot-V2 스타일).
// 모든 명령 텍스트가 여기에 있습니다. 명령 파일 안의 `langs`(있는 경우)가
// 우선합니다. 편집 후 봇을 재시작하세요.
module.exports = {
	"adduser": {
		"description": "이 채팅에 사용자를 초대하기",
		"guide": "{pn} [@tag | <user id> | @username]: 사용자용 초대 링크 만들기",
		"text": {
			"missing": "사용자 ID, 사용자 이름 또는 태그를 입력해 주세요.",
			"alreadyInGroup": "%1님은 이미 이 채팅에 있습니다.",
			"invite": "텔레그램 봇은 멤버를 강제로 추가할 수 없습니다. 이 초대 링크를 %1님과 공유해 주세요:\n%2",
			"notFound": "사용자를 찾을 수 없습니다."
		}
	},
	"admin": {
		"description": "관리자 역할 추가, 제거, 편집하기",
		"guide": "   {pn} [add | -a] <uid | @tag | reply>: 사용자에게 관리자 역할 추가하기\n   {pn} [remove | -r] <uid | @tag | reply>: 사용자의 관리자 역할 제거하기\n   {pn} [list | -l]: 모든 관리자 목록 보기",
		"text": {
			"added": "✅ | %1명의 사용자에게 관리자 역할을 추가했습니다:\n%2",
			"alreadyAdmin": "\n⚠️ | %1명의 사용자는 이미 관리자 역할을 가지고 있습니다:\n%2",
			"missingIdAdd": "⚠️ | 관리자 역할을 추가하려면 ID를 입력하거나 사용자를 태그해 주세요",
			"removed": "✅ | %1명의 사용자 관리자 역할을 제거했습니다:\n%2",
			"notAdmin": "⚠️ | %1명의 사용자는 관리자 역할을 가지고 있지 않습니다:\n%2",
			"missingIdRemove": "⚠️ | 관리자 역할을 제거하려면 ID를 입력하거나 사용자를 태그해 주세요",
			"listAdmin": "👑 | 관리자 목록:\n%1",
			"menu": "👑 관리자 관리\n아래에서 작업을 선택하세요.",
			"btnList": "📋 관리자 목록",
			"btnAdd": "➕ 관리자 추가",
			"btnRemove": "➖ 관리자 제거",
			"addHint": "관리자를 추가하려면 사용자를 태그하거나 해당 메시지에 답장한 뒤 보내세요: %1admin add <@tag | user id | reply>",
			"removeHint": "관리자를 제거하려면 보내세요: %1admin remove <@tag | user id | reply>"
		}
	},
	"adminonly": {
		"description": "봇 관리자 전용 모드 켜기/끄기",
		"guide": "{pn} [on | off]: 관리자 전용 모드 켜기/끄기\n   {pn} noti [on | off]: 관리자가 아닌 사용자를 위한 알림 켜기/끄기",
		"text": {
			"turnedOn": "봇 관리자 전용 모드를 켰습니다.",
			"turnedOff": "봇 관리자 전용 모드를 끌었습니다.",
			"turnedOnNoti": "관리자가 아닌 사용자를 위한 알림을 켰습니다.",
			"turnedOffNoti": "관리자가 아닌 사용자를 위한 알림을 끌었습니다.",
			"stateOn": "켜짐",
			"stateOff": "꺼짐",
			"modeLabel": "봇 관리자 전용 모드: %1",
			"notiLabel": "관리자가 아닌 사용자를 위한 알림: %1",
			"btnModeOn": "🟢 모드 켜기",
			"btnModeOff": "🔴 모드 끄기",
			"btnNotiOn": "🔔 알림 켜기",
			"btnNotiOff": "🔕 알림 끄기"
		}
	},
	"all": {
		"description": "모두(또는 관리자만) 사용자 메시지와 함께 멘션하기",
		"guide": "{pn} [text]: 사용자 텍스트와 함께 모두 멘션\n   {pn} admin [text]: 채팅 관리자만 멘션",
		"text": {
			"noMembers": "아직 멘션할 멤버를 모릅니다. 멤버는 말한 뒤에 기억됩니다.",
			"attentionPlease": "주의하세요:",
			"noAdmins": "이 채팅의 관리자를 모릅니다."
		}
	},
	"antichangeinfobox": {
		"description": "멤버가 채팅 이름이나 사진을 변경하지 못하게 하기",
		"guide": "{pn} avt [on | off]: 사진 변경 차단 켜기\n   {pn} name [on | off]: 이름 변경 차단 켜기\n   {pn} view: 현재 설정 보기",
		"text": {
			"on": "Anti-change %1이(가) 활성화되었습니다.",
			"off": "Anti-change %1이(가) 비활성화되었습니다.",
			"view": "Anti-change 설정:\n사진: %1\n이름: %2",
			"stateOn": "켜짐",
			"stateOff": "꺼짐",
			"btnPhotoOn": "🖼 사진 켜기",
			"btnPhotoOff": "🖼 사진 끄기",
			"btnNameOn": "✏️ 이름 켜기",
			"btnNameOff": "✏️ 이름 끄기"
		}
	},
	"appstore": {
		"description": "App Store와 Google Play에서 앱 검색하기",
		"guide": "{pn} <app name>: App Store 검색하기",
		"text": {
			"missing": "앱 이름을 입력해 주세요.",
			"notFound": "\"%1\"에 대한 앱을 찾을 수 없습니다.",
			"result": "📱 %1\n%2\n개발자: %3\n가격: %4\n스토어: %5",
			"artwork": "🖼️ 아트워크: %1",
			"developer": "개발자: %1",
			"rating": "평점: %1 (%2개)",
			"free": "무료",
			"price": "가격: %1",
			"size": "크기: %1",
			"genre": "장르: %1",
			"version": "버전: %1",
			"updated": "업데이트: %1",
			"minOs": "iOS %1 이상 필요",
			"btnAppStore": "🍎 App Store",
			"btnGooglePlay": "🤖 Google Play",
			"btnDeveloper": "🌐 개발자"
		}
	},
	"avatar": {
		"description": "사용자의 프로필 사진 가져오기",
		"guide": "{pn} [비움 | @tag | reply | <user id> | @username]: 프로필 사진 보기",
		"text": {
			"noPhoto": "이 사용자는 프로필 사진이 없습니다.",
			"notFound": "사용자를 찾을 수 없습니다.",
			"caption": "%1님의 프로필 사진"
		}
	},
	"backupdata": {
		"description": "모든 봇 데이터 백업 내보내기, 또는 답장한 .json 파일에서 복원하기",
		"guide": "{pn}: 사용자, 채팅, 전역 데이터의 JSON 백업 다운로드하기\n   {pn} restore: 데이터를 복원하려면 백업 .json 파일에 답장하기 (확인을 요청합니다)",
		"text": {
			"sending": "백업을 준비하고 있습니다...",
			"restoreNeedReply": "데이터를 복원하려면 백업 .json 파일에 {pn} restore로 답장해 주세요.",
			"wrongFile": "⚠️ 그 답장은 .json 문서가 아닙니다. {pn} restore로 백업 .json 파일에 답장해 주세요.",
			"downloadFailed": "⚠️ 답장한 파일을 다운로드할 수 없습니다. 다시 시도해 주세요.",
			"invalidJson": "⚠️ 그 파일은 유효한 JSON이 아닙니다. {pn}에서 내보낸 백업인지 확인해 주세요.",
			"invalidBackup": "⚠️ 잘못된 백업 파일입니다: {pn}에서 내보낸 것처럼 users, threads, global 배열이 포함되어야 합니다.",
			"confirmRestore": "⚠️ 이 백업을 복원할까요?\n\n사용자 *%1*명, 채팅 *%2*개, 전역 항목 *%3*개, 대시보드 항목 *%4*개\n\n현재 봇 데이터 전체를 *대체*합니다. 확인하려면 ✅ Yes를 탭해 주세요.",
			"restoring": "백업을 복원하고 있습니다...",
			"restored": "백업을 복원했습니다: 사용자 *%1*명, 채팅 *%2*개, 전역 항목 *%3*개, 대시보드 항목 *%4*개.",
			"restoreFailed": "복원에 실패했습니다. 일부 컬렉션은 이미 대체되었을 수 있습니다. 다시 시도하기 전에 다시 내보내고 확인해 주세요.",
			"cancelled": "복원이 취소되었습니다. 변경된 데이터가 없습니다.",
			"btnYesRestore": "✅ 예, 복원하기",
			"btnCancel": "❌ 취소",
			"backupCaption": "백업 (사용자 %1명, 채팅 %2개)"
		}
	},
	"badwords": {
		"description": "이 채팅에서 나쁜 단어 차단하기",
		"guide": "{pn} add <word...>: 나쁜 단어 추가하기\n   {pn} remove <word...>: 나쁜 단어 제거하기\n   {pn} list: 나쁜 단어 목록 보기\n   {pn} on | off: 필터 활성화 또는 비활성화하기\n   {pn} action [delete | warn]: 조치 선택하기",
		"text": {
			"added": "나쁜 단어가 추가되었습니다: %1",
			"removed": "나쁜 단어가 제거되었습니다: %1",
			"list": "이 채팅의 나쁜 단어:\n%1",
			"empty": "설정된 나쁜 단어가 없습니다.",
			"on": "나쁜 단어 필터가 활성화되었습니다.",
			"off": "나쁜 단어 필터가 비활성화되었습니다.",
			"action": "조치가 다음과 같이 설정되었습니다: %1",
			"detected": "⚠️ %1님, 그 단어를 사용하지 말아 주세요.",
			"btnList": "📋 단어 목록",
			"btnClear": "🧹 모두 지우기",
			"view": "나쁜 단어 필터:\n상태: %1\n조치: %2\n단어 (%3):\n%4",
			"stateOn": "켜짐",
			"stateOff": "꺼짐",
			"actionDelete": "삭제",
			"actionWarn": "경고",
			"btnStatusOn": "🟢 필터: 켜짐",
			"btnStatusOff": "🔴 필터: 꺼짐",
			"btnActionDelete": "🗑 조치: 삭제",
			"btnActionWarn": "⚠️ 조치: 경고",
			"btnConfirmClear": "✅ 예, 모두 지우기",
			"btnCancel": "❌ 취소",
			"confirmClear": "이 채팅의 나쁜 단어를 모두 지울까요?",
			"alreadyAdded": "이미 목록에 있습니다: %1",
			"notFound": "목록에 없습니다: %1",
			"moreHint": "…및 %1개 더. 나머지는 {pn} remove <word>를 사용하세요."
		}
	},
	"balance": {
		"description": "내 잔액 보기",
		"guide": "{pn} [비움 | @tag | reply | <user id>]",
		"text": {
			"balance": "💰 *%1*님은 *%2* 코인을 가지고 있습니다."
		}
	},
	"ban": {
		"description": "이 채팅에서 멤버 차단하기",
		"guide": "{pn} [@tag | <user id> | reply] [<reason>]: 멤버 차단하기\n   {pn} check: 차단된 멤버 확인하고 추방하기\n   {pn} unban [@tag | <user id> | reply]: 멤버 차단 해제하기\n   {pn} list: 차단된 멤버 보기",
		"text": {
			"notFoundTarget": "⚠️ 차단할 사람을 태그하거나, 답장하거나, ID를 입력해 주세요.",
			"notFoundTargetUnban": "⚠️ 차단을 해제할 사람을 태그하거나, 답장하거나, ID를 입력해 주세요.",
			"userNotBanned": "⚠️ 사용자 %1님은 이 채팅에서 차단되지 않았습니다.",
			"unbannedSuccess": "✅ %1님을 이 채팅에서 차단 해제했습니다.",
			"cantSelfBan": "⚠️ 자신을 차단할 수 없습니다!",
			"cantBanAdmin": "❌ 관리자를 차단할 수 없습니다!",
			"existedBan": "❌ 이 사람은 이미 차단되었습니다!",
			"noReason": "이유 없음",
			"bannedSuccess": "✅ %1님을 이 채팅에서 차단했습니다!",
			"needAdmin": "⚠️ 차단된 멤버를 제거하려면 봇에 관리자 권한이 필요합니다.",
			"noName": "텔레그램 사용자",
			"noData": "📑 이 채팅에는 차단된 멤버가 없습니다.",
			"listBanned": "📑 이 채팅의 차단된 멤버:\n%1",
			"content": "%1. %2 (%3)\n이유: %4\n차단 시간: %5\n",
			"needAdminToKick": "⚠️ 멤버 %1님(%2)은 이 채팅에서 차단되었지만, 봇이 제거할 수 없습니다. 봇을 관리자로 만들어 주세요.",
			"bannedKick": "⚠️ %1님은 이미 차단되었습니다!\nID: %2\n이유: %3\n차단 시간: %4\n\n봇이 이 멤버를 제거했습니다.",
			"btnListBanned": "📑 차단된 멤버"
		}
	},
	"busy": {
		"description": "방해 금지 모드. 태그될 때 봇이 알려줍니다",
		"guide": "{pn} [비우기 | <사유>]: 방해 금지 모드 켜기\n   {pn} off: 방해 금지 모드 끄기",
		"text": {
			"turnedOff": "✅ 방해 금지 모드가 꺼졌습니다.",
			"turnedOnWithReason": "✅ 사유와 함께 방해 금지 모드가 켜졌습니다: %1",
			"turnedOnWithoutReason": "✅ 방해 금지 모드가 켜졌습니다.",
			"alreadyOn": "사용자 %1님은 현재 바쁩니다.",
			"alreadyOnWithReason": "사용자 %1님은 현재 다음 사유로 바쁩니다: %2",
			"btnOn": "🔴 바빠요",
			"btnOff": "🟢 사용 가능"
		}
	},
	"callad": {
		"description": "이 채팅의 관리자 불러오기",
		"guide": "{pn} [사유]",
		"text": {
			"call": "📢 관리자를 호출합니다: %1\n사유: %2",
			"noAdmin": "이 채팅에서 관리자를 찾을 수 없습니다.",
			"noReason": "제공된 사유가 없습니다"
		}
	},
	"count": {
		"description": "봇이 참여한 이후 멤버들의 메시지 수 보기",
		"guide": "{pn}: 내 메시지 수 보기\n   {pn} @tag: 태그한 사용자 보기\n   {pn} all [페이지]: 모두의 메시지 수 보기 (버튼을 누르거나 페이지 번호를 답장으로 보내세요)",
		"text": {
			"count": "메시지 수:",
			"endMessage": "목록에 없는 멤버는 봇이 참여한 이후 메시지를 보내지 않았습니다.",
			"page": "페이지 [%1/%2]",
			"hint": "이전/다음 버튼을 누르거나 페이지 번호를 답장으로 보내세요.",
			"reply": "더 보려면 페이지 번호를 이 메시지에 답장으로 보내세요.",
			"result": "%1님은 %3개의 메시지로 %2위를 차지하고 있습니다.",
			"yourResult": "이 채팅에서 %2개의 메시지로 %1위를 차지하고 있습니다.",
			"invalidPage": "잘못된 페이지 번호입니다.",
			"btnPrev": "◀ 이전",
			"btnNext": "다음 ▶"
		}
	},
	"customrankcard": {
		"description": "내가 직접 랭크 카드 디자인하기",
		"guide": "   {pn} [maincolor | subcolor | linecolor | expbarcolor | progresscolor | alphasubcolor | textcolor | namecolor | expcolor | rankcolor | levelcolor | reset] <value>\n   의미:\n  + maincolor | background <value>: 랭크 카드의 메인 배경\n  + subcolor <value>: 서브 배경\n  + linecolor <value>: 메인 배경과 서브 배경 사이의 선 색상\n  + expbarcolor <value>: EXP 바 색상\n  + progresscolor <value>: 현재 EXP 바 색상\n  + alphasubcolor <value>: 서브 배경의 투명도 (0 -> 1)\n  + textcolor <value>: 텍스트 색상 (hex 색상 또는 rgba)\n  + namecolor <value>: 이름 색상\n  + expcolor <value>: EXP 텍스트 색상\n  + rankcolor <value>: 랭크 색상\n  + levelcolor <value>: 레벨 색상\n    • <value>는 hex 색상 코드, rgb, rgba, 그라디언트 (공백으로 구분한 색상) 또는 이미지 URL일 수 있습니다\n   {pn} reset: 모두 기본값으로 초기화\n   예시:\n    {pn} maincolor #fff000\n    {pn} maincolor #0093E9 #80D0C7\n    {pn} subcolor rgba(255,136,86,0.4)\n    {pn} reset",
		"text": {
			"invalidImage": "잘못된 이미지 URL입니다. 이미지 주소인 URL(jpg, jpeg, png, gif)을 선택해 주세요",
			"invalidAttachment": "잘못된 첨부 파일입니다. 이미지 파일을 선택해 주세요",
			"invalidColor": "잘못된 색상 코드입니다. hex 색상 코드(6자리) 또는 rgba 색상 코드를 선택해 주세요",
			"notSupportImage": "\"%1\" 옵션에서는 URL 이미지를 지원하지 않습니다",
			"success": "변경 사항이 저장되었습니다. 미리보기는 다음과 같습니다",
			"reseted": "모든 설정이 기본값으로 초기화되었습니다",
			"invalidAlpha": "0 -> 1 사이의 숫자를 선택해 주세요"
		}
	},
	"daily": {
		"description": "일일 선물 받기",
		"guide": "{pn}\n   {pn} info: 일일 선물 정보 보기",
		"text": {
			"monday": "월요일",
			"tuesday": "화요일",
			"wednesday": "수요일",
			"thursday": "목요일",
			"friday": "금요일",
			"saturday": "토요일",
			"sunday": "일요일",
			"alreadyReceived": "오늘의 선물을 이미 받았습니다. 내일 다시 와 주세요!",
			"received": "🎁 *%1 코인*과 *%2 EXP*를 받았습니다.",
			"btnSchedule": "📅 7일 일정"
		}
	},
	"emojimean": {
		"description": "이모지 의미 찾기",
		"guide": "{pn} <emoji>: 이모지 의미 찾기",
		"text": {
			"missingEmoji": "⚠️ 이모지를 입력하지 않았습니다",
			"meaningOfEmoji": "📌 이모지 %1의 의미:\n\n📄 첫 번째 의미: %2\n\n📑 추가 의미: %3%4\n\n📄 Shortcode: %5\n\n©️ 출처: %6\n\n📺 아래는 일부 플랫폼에서 표시되는 이모지 이미지입니다:",
			"meaningOfWikipedia": "\n\n📝 이 메시지에 반응하면 Wikipedia에서 \"%1\"의 의미를 볼 수 있습니다",
			"meanOfWikipedia": "📑 Wikipedia에서 \"%1\"의 의미:\n%2",
			"manyRequest": "⚠️ 봇이 너무 많은 요청을 보냈습니다. 나중에 다시 시도해 주세요",
			"notHave": "없음",
			"sectFirst": "📄 *첫 번째 의미*",
			"sectMore": "📑 *다른 의미*",
			"wikiHint": "📝 \"%1\"의 Wikipedia 의미를 보려면 이 메시지에 반응하세요",
			"shortcodeLine": "🔖 단축 코드: %1",
			"sourceLine": "©️ 출처: %1",
			"btnSource": "🔗 EmojiAll에서 열기"
		}
	},
	"emojimix": {
		"description": "두 이모지를 섞어 스티커 스타일 이미지 만들기",
		"guide": "{pn} <emoji1> <emoji2>: 두 이모지 섞기",
		"text": {
			"missing": "이모지 두 개를 입력해 주세요. 예시: {pn} 😂 ❤️",
			"failed": "해당 이모지를 섞을 수 없습니다."
		}
	},
	"eval": {
		"description": "JavaScript 코드 평가하기 (봇 관리자 전용)",
		"guide": "{pn} <code>: JavaScript를 실행하고 결과 표시하기",
		"text": {
			"result": "✅ 결과:\n%1"
		}
	},
	"event": {
		"description": "이벤트 명령 파일 관리 (로드, 언로드, 설치)",
		"guide": "{pn} load <event file name.js>: scripts/events에서 이벤트 파일 (재)로드하기\n{pn} loadall: 모든 이벤트 파일 다시 로드하기\n{pn} unload <event command name>: 로드된 이벤트 명령 언로드하기\n{pn} list: 로드된 이벤트 명령 목록 보기\n{pn} install <url> <event file name.js>: 이벤트 파일 다운로드, 저장 및 로드하기 (기존 파일은 확인을 요청합니다)\n{pn} install <event file name.js>: 답장한 메시지에서 코드 설치하기",
		"text": {
			"missingFileName": "⚠️ | 다시 로드할 이벤트 파일 이름을 입력해 주세요. 예시: {pn} load <file.js>",
			"loaded": "✅ | 이벤트 명령 \"%1\"을(를) 성공적으로 로드했습니다",
			"loadedError": "❌ | 이벤트 명령 \"%1\" 로드에 실패했습니다\n%2: %3",
			"loadedSuccess": "✅ | 이벤트 명령 %1개를 성공적으로 로드했습니다",
			"loadedFail": "❌ | 이벤트 명령 %1개 로드에 실패했습니다\n%2",
			"missingCommandNameUnload": "⚠️ | 언로드할 이벤트 명령 이름을 입력해 주세요",
			"notLoaded": "⚠️ | 이벤트 명령 \"%1\"이(가) 로드되어 있지 않습니다",
			"unloaded": "✅ | 이벤트 명령 \"%1\"을(를) 성공적으로 언로드했습니다",
			"missingUrlCodeOrFileName": "⚠️ | 설치할 URL 또는 코드와 이벤트 파일 이름을 입력해 주세요",
			"missingFileNameInstall": "⚠️ | 명령을 저장할 파일 이름(.js 확장자 포함)을 입력해 주세요",
			"invalidUrlOrCode": "⚠️ | 명령 코드를 가져올 수 없습니다",
			"invalidFileName": "⚠️ | 잘못된 이벤트 파일 이름입니다",
			"alreadExist": "⚠️ | 이벤트 파일 \"`%1`\"이(가) 이미 존재합니다. 기존 파일을 덮어쓸까요?\n덮어쓰려면 ✅ Yes를 누르거나 취소하려면 ❌ No를 누르세요.",
			"cancelled": "취소되었습니다.",
			"installed": "✅ | 이벤트 명령 \"%1\"을(를) 성공적으로 설치했습니다. 파일이 `%2`에 저장되었습니다",
			"installedError": "❌ | 이벤트 명령 \"%1\" 설치에 실패했습니다\n%2: %3",
			"missingFile": "⚠️ | 이벤트 파일 \"`%1`\"을(를) scripts/events에서 찾을 수 없습니다",
			"emptyList": "현재 로드된 이벤트 명령이 없습니다.",
			"list": "로드된 이벤트 명령 (%1):\n%2",
			"btnReloadEvent": "🔄 %1"
		}
	},
	"filteruser": {
		"description": "메시지 수 기준으로 비활성 멤버 필터링하기",
		"guide": "{pn} [<메시지 수>]: 해당 숫자보다 적은 메시지를 보낸 멤버 제거하기",
		"text": {
			"needAdmin": "⚠️ 봇을 이 채팅의 관리자로 설정해 주세요.",
			"confirm": "⚠️ 메시지가 *%1*개 미만인 멤버를 제거할까요? 확인하려면 ✅ Yes를 누르거나 반응해 주세요.",
			"cancelled": "취소되었습니다. 제거된 멤버가 없습니다.",
			"kickByMsg": "✅ 메시지가 %2개 미만인 멤버 %1명을 제거했습니다.",
			"kickError": "❌ 멤버 %1명 제거에 실패했습니다:\n%2",
			"noMsg": "✅ 메시지가 %1개 미만인 멤버가 없습니다.",
			"btnYesRemove": "✅ 예, 제거하기",
			"btnCancel": "❌ 취소"
		}
	},
	"guessnumber": {
		"description": "숫자 맞히기 게임",
		"guide": "{pn} [4 | 5 | 6] [single | multi]: 게임 시작하기\n   게임 메시지에 답장하여 추측 입력하기\n   {pn} rank <page>: 랭킹 보기\n   {pn} info [<user id> | @tag | reply]: 플레이어 통계 보기\n   {pn} reset: 랭킹 초기화하기 (봇 관리자 전용)",
		"text": {
			"charts": "🏆 랭킹:\n%1\n페이지 %2/%3",
			"noScore": "⭕ 아직 점수를 얻은 사람이 없습니다.",
			"noPermissionReset": "⚠️ 랭킹을 초기화할 권한이 없습니다.",
			"notFoundUser": "⚠️ 사용자 %1님은 랭킹에 없습니다.",
			"userRankInfo": "🏆 랭킹 정보:\n이름: %1\n점수: %2\n게임 수: %3\n승리: %4\n패배: %5\n승률: %6%\n총 시간: %7",
			"resetRankSuccess": "✅ 랭킹이 초기화되었습니다.",
			"invalidCol": "⚠️ 숫자는 4, 5, 6 중 하나여야 합니다.",
			"invalidMode": "⚠️ 모드는 single 또는 multi여야 합니다.",
			"created": "🎮 숫자 맞히기 게임이 시작되었습니다!\n숫자 자릿수: %1\n추측 횟수: %2\n이 메시지에 답장하여 %1자리 숫자를 추측해 주세요. 각 숫자는 한 번만 사용됩니다.",
			"invalidNumbers": "⚠️ 중복되지 않은 %1자리 숫자를 입력해 주세요.",
			"win": "🎉 %1님이 %2를 %3번의 시도에서 맞히고 %4점을 획득했습니다!",
			"loss": "🤦 패배했습니다. 정답 숫자는 %1이었습니다.",
			"hint": "힌트: 맞는 숫자 %1개, 맞는 위치 %2개. 남은 추측 횟수: %3",
			"notYourGame": "single 모드에서는 게임을 만든 사람만 플레이할 수 있습니다.",
			"joinBtn": "🎮 게임 참가",
			"notParticipant": "⚠️ 이 게임을 하려면 먼저 🎮 참가를 누르세요.",
			"playersLine": "참가한 플레이어: %1명",
			"menuTitle": "🎮 숫자 맞히기 게임\n시작할 모드를 선택하거나 랭킹을 확인하세요.",
			"btnSingle": "싱글 · %1자리",
			"btnMulti": "멀티 · %1자리",
			"btnRank": "🏆 랭킹"
		}
	},
	"help": {
		"description": "명령 사용법 보기",
		"guide": "{pn} [비움 | <page number> | <command name>]\n   {pn} <command name> [-u | usage | -g | guide]: 명령 사용법만 보기\n   {pn} <command name> [-i | info]: 명령 정보만 보기\n   {pn} <command name> [-r | role]: 명령 역할만 보기\n   {pn} <command name> [-a | alias]: 명령 별칭만 보기",
		"text": {
			"commandNotFound": "\"%1\" 명령이 존재하지 않습니다",
			"pageNotFound": "페이지 %1이(가) 존재하지 않습니다",
			"doNotHave": "없음",
			"commandsList": "명령 목록",
			"pageLine": "페이지 [%1/%2]",
			"currentlyHas": "현재 봇에는 %1개의 명령을 사용할 수 있습니다",
			"typePage": "» 페이지를 보려면 %1help <page>를 입력하세요",
			"typeCommand": "» 자세한 내용을 보려면 %1help <command>를 입력하세요",
			"btnPrev": "◀ 이전",
			"btnNext": "다음 ▶",
			"btnBack": "⬅ 목록으로 돌아가기",
			"role0": "0 (모든 사용자)",
			"role1": "1 (그룹 관리자)",
			"role2": "2 (봇 관리자)",
			"noDescription": "설명 없음",
			"unknownAuthor": "알 수 없음",
			"descLine": "│ 설명: %1",
			"aliasesLine": "│ 다른 이름: %1",
			"versionLine": "│ 버전: %1",
			"roleLine": "│ 권한: %1",
			"cooldownLine": "│ 쿨다운: %1s",
			"authorLine": "│ 작성자: %1",
			"categoryLine": "│ 카테고리: %1",
			"nameLine": "│ 이름: %1",
			"usageTitle": "╭── 사용법 ────",
			"infoTitle": "╭── 정보 ────",
			"roleTitle": "╭── 권한 ────",
			"aliasTitle": "╭── 별칭 ────",
			"nameTitle": "╭── 이름 ────",
			"infoSection": "├── 정보",
			"usageSection": "├── 사용법",
			"notesSection": "├── 참고",
			"notesChange": "│ <...> 안의 내용은 변경할 수 있습니다",
			"notesChoose": "│ [a|b|c]는 a 또는 b 또는 c를 의미합니다",
			"sectionClose": "╰──────────────",
			"categorizedHeader": "🤖 TeleBot 명령 (%1)",
			"categorizedFooter": "자세한 내용을 보려면 %1help <command>를 입력하세요.",
			"helloLine": "안녕하세요, %1님!\n여기에 명령 목록이 있습니다",
			"totalCommands": "전체 명령: %1개",
			"permissionLine": "» 권한: %1",
			"timeLine": "» 명령당 시간: %1초",
			"usageGuideLabel": "» 사용 안내:",
			"notesLabel": "» 참고:",
			"noteChangeV2": "• <XXXXX> 안의 내용은 변경할 수 있습니다",
			"noteChooseV2": "• [a|b|c]는 a 또는 b 또는 c입니다",
			"descLineV2": "» 설명: %1",
			"aliasesLineV2": "» 다른 이름: %1",
			"categoryLineV2": "» 카테고리: %1",
			"versionLineV2": "» 버전: %1",
			"authorLineV2": "» 작성자: %1",
			"nameLineV2": "이름: %1"
		}
	},
	"ignoreonlyad": {
		"description": "봇 관리자 전용 모드에서 무시되는 명령 추가 또는 제거",
		"guide": "{pn} <command...>: 무시 목록에 명령 추가하기\n   {pn} remove <command...>: 무시 목록에서 명령 제거하기\n   {pn} list: 무시 목록 보기",
		"text": {
			"list": "관리자 전용 모드에서 무시되는 명령:\n%1",
			"empty": "무시 목록이 비어 있습니다.",
			"added": "추가됨: %1",
			"removed": "제거됨: %1",
			"menu": "🛡️ 봇 관리자 전용 모드: %1\n무시된 명령어: %2",
			"stateOn": "켜짐",
			"stateOff": "꺼짐",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기"
		}
	},
	"ignoreonlyadbox": {
		"description": "그룹 관리자 전용 모드에서 무시되는 명령 추가 또는 제거",
		"guide": "{pn} <chat id> <command...>: 특정 채팅의 무시 목록에 명령 추가하기\n   {pn} remove <chat id> <command...>: 명령 제거하기\n   {pn} list <chat id>: 무시 목록 보기\n   채팅 ID를 생략하면 현재 채팅이 사용됩니다.",
		"text": {
			"list": "채팅 %1의 관리자 전용 모드에서 무시되는 명령:\n%2",
			"empty": "무시 목록이 비어 있습니다.",
			"added": "채팅 %1에 추가됨: %2",
			"removed": "채팅 %1에서 제거됨: %2",
			"menu": "🛡️ 이 채팅의 그룹 관리자 전용 모드: %1\n무시된 명령어: %2",
			"stateOn": "켜짐",
			"stateOff": "꺼짐",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기"
		}
	},
	"jsontomongodb": {
		"description": "현재 데이터베이스를 MongoDB로 가져올 수 있는 JSON 덤프로 내보내기",
		"guide": "{pn}: 현재 데이터 전체(users, threads, global, dashboard)를 컬렉션 이름으로 키가 지정된 하나의 JSON 덤프로 내보내기 — MongoDB로 가져올 준비가 된 형태입니다. 이 봇에는 MongoDB 드라이버가 없으므로 실시간 마이그레이션은 수행되지 않습니다.",
		"text": {
			"error": "❌ MongoDB 덤프 내보내기 실패:\n%1",
			"success": "✅ 현재 데이터베이스를 MongoDB로 가져올 수 있는 JSON 덤프로 내보냈습니다:\n• users: %1 documents\n• threads: %2 documents\n• global: %3 documents\n• dashboard: %4 documents\n\n파일 구조: 컬렉션 이름으로 키가 지정된 하나의 JSON 객체 ({ users: [...], threads: [...], global: [...], dashboard: [...] }).\n가져오기: 각 배열을 추출하고 예: `mongoimport --db telebot --collection users --jsonArray --file users.json` 명령을 실행하세요 (또는 Compass/MongoDB Atlas를 통해 각 배열을 가져오세요).\n\n참고: 실시간 마이그레이션은 수행되지 않았습니다 — 이 봇에는 MongoDB 드라이버/백엔드가 없으며 가짜로 만들어서는 안 됩니다. 실시간 백엔드는 config.json의 `database.type`으로 선택됩니다(database/connectDB.js 참조). 현재 유형: %5."
		}
	},
	"jsontosqlite": {
		"description": "현재 데이터베이스를 SQLite 파일로 내보내기",
		"guide": "{pn}: 현재 데이터 전체(users, threads, global, dashboard)를 실제 .sqlite 파일 다운로드로 내보내기. config.json의 실시간 백엔드와 관계없이 작동합니다. 이는 스냅샷 내보내기일 뿐이며 실시간 데이터베이스를 변경하지 않습니다.",
		"text": {
			"error": "❌ SQLite 데이터베이스 내보내기 실패:\n%1",
			"success": "✅ 현재 데이터베이스를 SQLite로 내보냈습니다:\n• Users: %1\n• Threads: %2\n• Global: %3\n• Dashboard: %4\n\nTables: users(id, data), threads(id, data), global(id, data), dashboard(id, data) — database/connectDB.js와 동일한 구조.\n현재 database.type: %5 (스냅샷 전용; 실시간 백엔드 변경 없음)"
		}
	},
	"kick": {
		"description": "이 채팅에서 멤버 제거하기 (나중에 다시 참여할 수 있음)",
		"guide": "{pn} [@tag | <user id> | reply]: 멤버 강퇴하기",
		"text": {
			"notFoundTarget": "⚠️ 강퇴할 멤버를 태그하거나, 답장하거나, ID를 입력해 주세요.",
			"cantSelfKick": "⚠️ 자신을 강퇴할 수 없습니다!",
			"cantKickAdmin": "❌ 관리자를 강퇴할 수 없습니다!",
			"kicked": "✅ %1님을 이 채팅에서 강퇴했습니다.",
			"needAdmin": "⚠️ 멤버를 강퇴하려면 봇에 관리자 권한이 필요합니다."
		}
	},
	"loadconfig": {
		"description": "디스크에서 설정 파일 다시 불러오기",
		"guide": "{pn} [empty]: config.json 및 configCommands.json 다시 불러오기",
		"text": {
			"reloaded": "설정 파일이 다시 불러와졌습니다."
		}
	},
	"moon": {
		"description": "선택한 밤의 달 사진을 확인하세요 (dd/mm/yyyy)",
		"guide": "{pn} <day/month/year>\n   {pn} <day/month/year> <caption>",
		"text": {
			"invalidDateFormat": "DD/MM/YYYY 형식으로 올바른 날짜를 입력하세요",
			"error": "%1의 달 사진을 가져오는 중 오류가 발생했습니다",
			"invalidDate": "%1은 유효한 날짜가 아닙니다",
			"caption": "- %1의 달 사진",
			"menuTitle": "🌙 날짜를 선택하세요:",
			"btn_today": "오늘",
			"btn_yesterday": "어제",
			"btn_tomorrow": "내일"
		}
	},
	"notification": {
		"description": "알려진 모든 채팅에 알림을 보내세요",
		"guide": "{pn} <message>: 알려진 모든 그룹에 방송\n   {pn} private <message>: 알려진 모든 개인 채팅에 방송\n   {pn} confirm: 마지막 방송 확인",
		"text": {
			"confirm": "이 알림을 *%1*개의 채팅에 보내시겠습니까?\n\n%2\n\n확인하려면 ✅ 보내기를 탭하거나 이 메시지에 반응하세요.",
			"cancelled": "방송이 취소되었습니다.",
			"sending": "알림을 보내는 중입니다...",
			"success": "%1개의 채팅에 알림을 보냈습니다. 실패: %2",
			"missing": "메시지를 입력하세요.",
			"btnSend": "✅ 보내기",
			"btnCancel": "❌ 취소",
			"menuTitle": "📢 알림 방송\n받을 대상을 선택하세요.",
			"btnAllChats": "📢 모든 채팅",
			"btnPrivateChats": "🔒 개인 채팅",
			"btnHelp": "❔ 도움말",
			"menuAllHint": "모든 채팅에 방송하려면 보내세요:\n{pn} <message>\n확인을 요청합니다.",
			"menuPrivateHint": "개인 채팅에 방송하려면 보내세요:\n{pn} private <message>\n확인을 요청합니다.",
			"menuHelp": "사용법:\n{pn} <message>: 모든 채팅\n{pn} private <message>: 개인 채팅\n{pn} confirm: 마지막 방송 확인"
		}
	},
	"onlyadminbox": {
		"description": "이 채팅에 대한 그룹 관리자 전용 모드를 켜기/끄기",
		"guide": "{pn} [on | off]: 관리자 전용 모드 켜기/끄기\n   {pn} noti [on | off]: 관리자가 아닌 사용자를 위한 알림 켜기/끄기",
		"text": {
			"turnedOn": "그룹 관리자 전용 모드가 켜졌습니다.",
			"turnedOff": "그룹 관리자 전용 모드가 꺼졌습니다.",
			"turnedOnNoti": "관리자가 아닌 사용자를 위한 알림이 켜졌습니다.",
			"turnedOffNoti": "관리자가 아닌 사용자를 위한 알림이 꺼졌습니다.",
			"syntaxError": "구문 오류입니다. {pn} on 또는 {pn} off만 사용하세요",
			"stateOn": "🛡️ 그룹 관리자 전용 모드가 현재 켜져 있습니다.",
			"stateOff": "🛡️ 그룹 관리자 전용 모드가 현재 꺼져 있습니다.",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기"
		}
	},
	"prefix": {
		"description": "이 채팅의 명령어 접두사를 확인하거나 변경하세요",
		"guide": "{pn}: 현재 접두사 확인\n   {pn} <new prefix>: 이 채팅에 새 접두사 설정 (그룹 관리자 전용)\n   {pn} default: 전역 접두사로 초기화",
		"text": {
			"current": "현재 접두사: %1\n전역 접두사: %2",
			"changed": "접두사가 변경되었습니다: %1",
			"reset": "접두사가 전역 접두사로 초기화되었습니다: %1",
			"noPermission": "접두사를 변경할 수 있는 사람은 그룹 관리자만입니다.",
			"missing": "새 접두사를 입력하세요.",
			"pickHint": "빠른 설정 (또는 {pn} <새 접두사> 사용):",
			"btnReset": "🔄 기본 접두사"
		}
	},
	"rank": {
		"description": "내 레벨 또는 태그된 사람의 레벨을 확인하세요. 여러 사람을 태그할 수 있습니다",
		"guide": "   {pn} [empty | @tags]",
		"text": {
			"rankCard": "【 *랭크* 】\n*이름:* %1\n*레벨:* %2\n*EXP:* %3 / %4\n*순위:* %5\n[%6]"
		}
	},
	"rankup": {
		"description": "레벨 업 알림 켜기/끄기",
		"guide": "{pn} [on | off]",
		"text": {
			"syntaxError": "구문 오류입니다. {pn} on 또는 {pn} off만 사용하세요",
			"turnedOn": "레벨 업 알림이 켜졌습니다",
			"turnedOff": "레벨 업 알림이 꺼졌습니다",
			"notiMessage": "🎉 축하합니다 {userName}! %1 레벨에 도달했습니다.",
			"stateOn": "🔔 레벨업 알림이 켜져 있습니다.",
			"stateOff": "🔕 레벨업 알림이 꺼져 있습니다.",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기"
		}
	},
	"refresh": {
		"description": "채팅 정보 새로고침 (이름 및 관리자)",
		"guide": "{pn}",
		"text": {
			"done": "채팅 정보가 새로고침되었습니다: %1 (관리자 %2명)",
			"failed": "채팅 정보를 새로고침할 수 없습니다. 봇이 이 채팅에 있는지 확인하세요."
		}
	},
	"restart": {
		"description": "봇 재시작",
		"guide": "{pn}: 봇 재시작 (확인 요청)\n   {pn} -f: 확인 없이 즉시 재시작",
		"text": {
			"restartting": "🔄 봇을 재시작하는 중입니다...",
			"confirmRestart": "⚠️ 지금 봇을 재시작할까요?",
			"btnYesRestart": "✅ 예, 재시작",
			"btnCancel": "❌ 취소",
			"cancelled": "⌛ 재시작이 취소되었습니다."
		}
	},
	"rules": {
		"description": "그룹 규칙을 만들고, 보고, 편집하고, 이동하고, 삭제하세요",
		"guide": "{pn} [add | -a] <rule>: 규칙 추가\n   {pn}: 그룹 규칙 보기\n   {pn} [edit | -e] <n> <content>: 규칙 n 편집\n   {pn} [move | -m] <n1> <n2>: 규칙 교환\n   {pn} [delete | -d] <n>: 규칙 n 삭제\n   {pn} [remove | -r]: 모든 규칙 삭제",
		"text": {
			"yourRules": "그룹 규칙:\n%1",
			"noRules": "이 그룹에는 아직 규칙이 없습니다. %1rules add <rule> 로 하나 추가하세요.",
			"noPermissionAdd": "규칙을 추가할 수 있는 사람은 관리자만입니다.",
			"noContent": "규칙 내용을 입력하세요.",
			"success": "규칙이 추가되었습니다.",
			"noPermissionEdit": "규칙을 편집할 수 있는 사람은 관리자만입니다.",
			"invalidNumber": "규칙 번호를 입력하세요.",
			"rulesNotExist": "규칙 %1이 존재하지 않습니다.",
			"numberRules": "이 그룹에는 규칙이 %1개 있습니다.",
			"noContentEdit": "규칙 %1의 새 내용을 입력하세요.",
			"successEdit": "규칙 %1이 업데이트되었습니다: %2",
			"noPermissionMove": "규칙을 이동할 수 있는 사람은 관리자만입니다.",
			"invalidNumberMove": "교환할 규칙 번호 두 개를 입력하세요.",
			"sameNumberMove": "같은 규칙은 교환할 수 없습니다.",
			"rulesNotExistMove2": "규칙 %1과 %2 중 적어도 하나가 존재하지 않습니다.",
			"successMove": "규칙 %1과 %2가 교환되었습니다.",
			"noPermissionDelete": "규칙을 삭제할 수 있는 사람은 관리자만입니다.",
			"invalidNumberDelete": "삭제할 규칙 번호를 입력하세요.",
			"successDelete": "규칙 %1이 삭제되었습니다: %2",
			"noPermissionRemove": "모든 규칙을 제거할 수 있는 사람은 관리자만입니다.",
			"confirmRemove": "⚠️ 이 채팅의 *모든* 규칙을 삭제하시겠습니까? 확인하려면 ✅ 예를 탭하거나 이 메시지에 반응하세요.",
			"cancelled": "취소되었습니다. 규칙이 유지되었습니다.",
			"successRemove": "모든 규칙이 삭제되었습니다.",
			"invalidNumberView": "볼 규칙 번호를 입력하세요.",
			"btnYesDeleteAll": "✅ 예, 모두 삭제",
			"btnCancel": "❌ 취소",
			"btnAddRule": "➕ 규칙 추가",
			"btnClearRules": "🗑 모두 삭제",
			"addHint": "규칙을 추가하려면 보내세요: %1rules add <rule>"
		}
	},
	"sendnoti": {
		"description": "관리하는 그룹에 알림을 만들고 보내세요",
		"guide": "{pn} create <groupName>: 알림 그룹 만들기\n   {pn} add <groupName>: 현재 채팅을 알림 그룹에 추가 (그룹 관리자 전용)\n   {pn} list: 내 알림 그룹 목록 보기\n   {pn} info <groupName>: 알림 그룹 보기\n   {pn} delete <groupName>: 현재 채팅을 그룹에서 제거 (생성자 전용)\n   {pn} send <groupName> | <message>: 그룹의 모든 채팅에 보내기\n   {pn} remove <groupName>: 알림 그룹 삭제 (생성자 전용)",
		"text": {
			"missingGroupName": "알림 그룹 이름을 입력하세요.",
			"groupNameExists": "이미 \"%1\" 이름의 알림 그룹을 만들었습니다.",
			"createdGroup": "알림 그룹이 만들어졌습니다:\n이름: %1\nID: %2",
			"groupNameNotExists": "%1 이름의 알림 그룹을 만들지 않았거나 가입하지 않았습니다",
			"notAdmin": "이 채팅의 관리자가 아닙니다.",
			"added": "이 채팅이 알림 그룹에 추가되었습니다: %1",
			"notInGroup": "이 채팅은 알림 그룹 %1에 없습니다.",
			"emptyList": "아직 알림 그룹을 만들지 않았거나 가입하지 않았습니다.",
			"showList": "내 알림 그룹:\n%1",
			"deleted": "이 채팅이 알림 그룹에서 제거되었습니다: %1",
			"removed": "알림 그룹이 삭제되었습니다: %1",
			"missingGroupNameToSend": "알림 그룹 이름과 메시지를 입력하세요: send <name> | <message>",
			"groupIsEmpty": "알림 그룹 \"%1\"이 비어 있습니다.",
			"sending": "%1개의 채팅에 보내는 중입니다...",
			"success": "\"%2\"의 %1개 채팅에 보냈습니다. 실패: %3",
			"groupInfo": "그룹: %1\nID: %2\n생성일: %3\n채팅: %4",
			"menuTitle": "📣 알림 그룹\n그룹을 만들거나 목록, 도움말을 확인하세요.",
			"btnCreate": "➕ 만들기",
			"btnList": "📋 목록",
			"btnHelp": "❔ 도움말",
			"menuCreateHint": "그룹을 만들려면 보내세요:\n{pn} create <group name>",
			"menuHelp": "사용법:\n{pn} create <name>\n{pn} add <name>\n{pn} list\n{pn} info <name>\n{pn} send <name> | <message>\n{pn} delete <name>\n{pn} remove <name>"
		}
	},
	"setalias": {
		"description": "이 채팅 또는 전역적으로 명령어에 사용자 지정 별칭을 설정하세요",
		"guide": "{pn} <command> <alias...>: 이 채팅에서 명령어에 별칭 추가\n   {pn} <command> -d <alias...>: 별칭 제거\n   {pn} global <command> <alias...>: 전역 별칭 설정 (봇 관리자 전용)\n   {pn} list: 이 채팅의 별칭 목록 보기",
		"text": {
			"commandNotFound": "\"%1\" 명령을 찾을 수 없습니다.",
			"aliasExists": "\"%1\" 별칭이 이미 존재합니다.",
			"added": "\"%1\" 명령에 대한 별칭 %2이 추가되었습니다.",
			"removed": "\"%1\" 명령에서 별칭 %2이 제거되었습니다.",
			"empty": "이 채팅에는 사용자 지정 별칭이 없습니다.",
			"list": "이 채팅의 사용자 지정 별칭:\n%1",
			"noPermission": "전역 별칭을 설정할 수 있는 사람은 봇 관리자만입니다.",
			"savedGlobal": "\"%1\" 명령에 대한 전역 별칭 %2이 저장되었습니다.",
			"btnRemove": "🗑 %1 제거"
		}
	},
	"setavt": {
		"description": "사진 또는 이미지 URL로 봇 프로필 사진 설정",
		"guide": "{pn} <image url>: URL에서 프로필 사진 설정\n   또는 사진 메시지에 {pn}로 답장하세요",
		"text": {
			"done": "프로필 사진이 업데이트되었습니다.",
			"missing": "이미지 URL을 보내거나 사진에 답장해 주세요.",
			"failed": "프로필 사진을 설정하지 못했습니다. 봇이 프로필 사진을 변경할 권한이 필요할 수 있습니다."
		}
	},
	"setlang": {
		"description": "이 채팅의 언어 설정",
		"guide": "{pn} <en|ne|ko>: 내 언어 설정하기 (누구나, 어느 채팅에서나)\n{pn} <lang> -g: 이 그룹 언어 설정 (그룹 관리자)\n{pn} auto: 내 선호도 삭제 (그룹 따르기)\n{pn} auto -g: 그룹이 각 사용자의 선호도를 따름 (그룹 관리자)\n{pn}: 현재 설정 보기",
		"text": {
			"changed": "언어가 다음으로 설정되었습니다: %1",
			"unsupported": "지원하지 않는 언어 \"%1\"입니다. 사용 가능: en, ne, ko",
			"personalSet": "내 선호 언어가 이제: %1",
			"groupSet": "그룹 언어가 %1으로 설정되었습니다",
			"groupAuto": "그룹 언어가 자동(auto)으로 설정되었습니다 — 각 사용자의 선호도가 우선합니다(그다음 글로벌).",
			"personalAuto": "선호도가 삭제되었습니다 — 그룹/글로벌 언어를 사용합니다.",
			"noPermissionGroup": "그룹 언어는 그룹 관리자만 설정할 수 있습니다(-g 사용).",
			"viewPersonal": "개인: %1",
			"viewGroup": "그룹: %1",
			"viewEffective": "나에게 적용되는 언어: %1",
			"noneWord": "없음",
			"menuTitle": "🌐 언어 설정",
			"btnAuto": "자동",
			"lang_en": "English",
			"lang_ne": "नेपाली",
			"lang_ko": "한국어"
		}
	},
	"setleave": {
		"description": "나가는 멤버를 위한 퇴장 메시지 맞춤 설정",
		"guide": "{pn} <text>: 퇴장 텍스트 설정. 플레이스홀더: {userName}, {userNameTag}, {boxName}, {threadName}, {type}, {time}, {session}\n   {pn} file <image url>: 퇴장 첨부 파일 URL 설정\n   {pn} on: 퇴장 메시지 활성화\n   {pn} off: 퇴장 메시지 비활성화\n   {pn} reset: 기본값으로 초기화\n   {pn} view: 현재 퇴장 메시지 보기",
		"text": {
			"changed": "퇴장 메시지가 업데이트되었습니다.",
			"changedFile": "퇴장 첨부 파일이 업데이트되었습니다.",
			"turnedOn": "퇴장 메시지가 활성화되었습니다.",
			"turnedOff": "퇴장 메시지가 비활성화되었습니다.",
			"reset": "퇴장 메시지가 초기화되었습니다.",
			"view": "퇴장 메시지:\n%1\n활성화됨: %2",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기",
			"btnReset": "🔄 초기화"
		}
	},
	"setrankup": {
		"description": "이 채팅의 랭크업 메시지 구성",
		"guide": "{pn} text <message>: 랭크업 텍스트 설정. 플레이스홀더: {userName}, {userNameTag}, {oldRank}, {currentRank}\n   {pn} file <image url>: 랭크업 첨부 파일 URL 설정\n   {pn} reset: 랭크업 설정 초기화",
		"text": {
			"changedMessage": "랭크업 메시지가 업데이트되었습니다: %1",
			"changedFile": "랭크업 첨부 파일이 업데이트되었습니다.",
			"reset": "랭크업 설정이 초기화되었습니다.",
			"missingAttachment": "이미지 URL을 입력해 주세요.",
			"useUrlHint": "첨부에는 URL을 사용하세요: {pn} file <image url>",
			"view": "랭크업 메시지:\n%1\n첨부 파일: %2",
			"btnReset": "🔄 랭크업 초기화"
		}
	},
	"setrole": {
		"description": "이 채팅에서 명령의 역할 편집",
		"guide": "{pn} <commandName> <new role>: 명령에 새 역할 설정\n   new role = 0: 누구나 사용 가능\n   new role = 1: 그룹 관리자만 사용 가능\n   new role = default: 명령의 기본값으로 초기화\n   {pn} [viewrole | view | show]: 편집된 명령 보기",
		"text": {
			"noEditedCommand": "✅ 그룹에 편집된 명령이 없습니다.",
			"editedCommand": "⚠️ 이 채팅에서 역할이 편집된 명령:\n",
			"noPermission": "❗ 이 명령은 그룹 관리자만 사용할 수 있습니다.",
			"commandNotFound": "\"%1\" 명령을 찾을 수 없습니다.",
			"noChangeRole": "❗ \"%1\" 명령의 역할을 변경할 수 없습니다.",
			"resetRole": "\"%1\" 명령의 역할이 기본값으로 초기화되었습니다.",
			"changedRole": "\"%1\" 명령의 역할이 %2(으)로 변경되었습니다.",
			"btnReset": "↩️ %1 초기화"
		}
	},
	"setwelcome": {
		"description": "새 멤버를 위한 환영 메시지 맞춤 설정",
		"guide": "{pn} <text>: 환영 텍스트 설정. 플레이스홀더: {userName}, {userNameTag}, {boxName}, {threadName}, {session}, {multiple}\n   {pn} file <image url>: 환영 첨부 파일 URL 설정\n   {pn} on: 환영 메시지 활성화\n   {pn} off: 환영 메시지 비활성화\n   {pn} reset: 기본값으로 초기화\n   {pn} view: 현재 환영 메시지 보기",
		"text": {
			"changed": "환영 메시지가 업데이트되었습니다.",
			"changedFile": "환영 첨부 파일이 업데이트되었습니다.",
			"turnedOn": "환영 메시지가 활성화되었습니다.",
			"turnedOff": "환영 메시지가 비활성화되었습니다.",
			"reset": "환영 메시지가 초기화되었습니다.",
			"view": "환영 메시지:\n%1\n활성화됨: %2",
			"btnOn": "✅ 켜기",
			"btnOff": "❌ 끄기",
			"btnReset": "🔄 초기화"
		}
	},
	"shell": {
		"description": "서버에서 셸 명령 실행 (봇 관리자만)",
		"guide": "{pn} <command>"
	},
	"shortcut": {
		"description": "이 채팅에 텍스트 단축어 추가",
		"guide": "{pn} add <word> => <content>: 단축어 추가\n   {pn} del <word>: 단축어 삭제\n   {pn} remove: 이 채팅의 모든 단축어 삭제 (그룹 관리자만)\n   {pn} list [start|end|contain <keyword>]: 단축어 목록 보기",
		"text": {
			"missingContent": "단축어 내용을 입력해 주세요. 예시: {pn} add hi => Hello everyone",
			"shortcutExists": "단축어 \"%1\"이(가) 이미 존재합니다. 교체하려면 ✅ 예를 탭하거나 이 메시지에 반응해 주세요.",
			"cancelled": "취소되었습니다.",
			"shortcutExistsByOther": "단축어 \"%1\"은(는) 다른 멤버가 추가했습니다. 다른 키워드를 선택해 주세요.",
			"added": "단축어 %1 => %2 추가됨",
			"addedAttachment": " 첨부 파일 %1개 포함",
			"missingKey": "삭제할 단축어 키워드를 입력해 주세요.",
			"notFound": "이 채팅에서 \"%1\"에 대한 단축어를 찾을 수 없습니다.",
			"onlyAdmin": "다른 사람이 추가한 단축어는 관리자만 삭제할 수 있습니다.",
			"deleted": "단축어 %1 삭제됨",
			"empty": "이 채팅에는 단축어가 없습니다.",
			"list": "단축어:\n%1",
			"onlyAdminRemoveAll": "모든 단축어는 그룹 관리자만 제거할 수 있습니다.",
			"confirmRemoveAll": "이 채팅의 *모든* 단축어를 제거할까요? 확인하려면 ✅ 예를 탭하거나 반응해 주세요.",
			"removedAll": "모든 단축어가 제거되었습니다.",
			"btnYes": "✅ 예",
			"btnCancel": "❌ 취소",
			"btnDelete": "🗑 %1 삭제"
		}
	},
	"sorthelp": {
		"description": "카테고리별로 그룹화된 명령을 이미지로 보기",
		"guide": "{pn}: 버튼으로 정렬 방식 선택\n   {pn} -c: 카테고리 모드 즉시 설정\n   {pn} -n: 이름 모드 즉시 설정\n   {pn} -f: 정렬 방식 즉시 전환",
		"text": {
			"titleLine": "TeleBot-V3 명령 (%1)",
			"textHeader": "📚 명령 카테고리 (%1)",
			"textFooter": "자세한 내용을 보려면 %1help <command>를 입력하세요.",
			"chooseMethod": "정렬 방식을 선택하세요:\n현재 방식: %1",
			"btnCategory": "카테고리",
			"btnName": "이름",
			"updatedCategory": "정렬 방식이 카테고리로 업데이트되었습니다.",
			"updatedName": "정렬 방식이 이름으로 업데이트되었습니다."
		}
	},
	"start": {
		"description": "봇 환영 메시지 표시",
		"guide": "{pn}",
		"text": {
			"welcome": "👋 안녕하세요 {userName}님!\n\n저는 모듈형 텔레그램 봇 *{botName}*입니다.\n접두사: `{prefix}`\n모든 명령을 보려면 `{prefix}help`를 입력하세요.",
			"btnCommands": "📖 명령",
			"btnAddGroup": "➕ 그룹에 추가"
		}
	},
	"thread": {
		"description": "봇 시스템에서 채팅 관리하기",
		"guide": "{pn} [find | -f | search | -s] <name>: 이름으로 채팅 검색하기\n   {pn} [ban | -b] [<chat id> | empty] <reason>: 봇에서 채팅 차단하기\n   {pn} unban [<chat id> | empty]: 채팅 차단 해제하기\n   {pn} info [<chat id> | empty]: 채팅 정보 보기",
		"text": {
			"found": "🔎 \"%2\"와(과) 일치하는 채팅 %1개(를) 찾았습니다:\n%3",
			"notFound": "❌ \"%1\"와(과) 일치하는 채팅을 찾지 못했습니다.",
			"hasBanned": "채팅 [%1 | %2]은(는) 이미 차단되어 있습니다:\n이유: %3\n시간: %4",
			"banned": "채팅 [%1 | %2]을(를) 차단했습니다.\n이유: %3\n시간: %4",
			"notBanned": "채팅 [%1 | %2]은(는) 차단되어 있지 않습니다.",
			"unbanned": "채팅 [%1 | %2]의 차단을 해제했습니다.",
			"missingReason": "차단 사유가 필요합니다.",
			"info": "» 채팅 ID: %1\n» 이름: %2\n» 유형: %3\n» 알려진 멤버: %4\n» 관리자: %5\n» 전체 메시지: %6%7",
			"menuTitle": "🧵 작업을 선택하세요:",
			"btn_find": "🔍 찾기",
			"btn_info": "ℹ️ 정보 (이 채팅)",
			"btn_ban": "🚫 차단",
			"btn_unban": "✅ 차단 해제 (이 채팅)",
			"hint_find": "사용법: {pn} find <name> (또는 {pn} find -j)",
			"hint_ban": "사용법: {pn} ban [<chat id>] <reason>"
		}
	},
	"tid": {
		"description": "이 채팅의 채팅 ID 보기",
		"guide": "{pn}"
	},
	"translate": {
		"description": "텍스트 번역하기",
		"guide": "{pn} -<lang> <text>: 언어로 번역\n{pn} <text>: 영어로 번역\n메시지에 답장하고 {pn} -<lang> 입력",
		"text": {
			"missing": "대상 언어와 텍스트를 입력하세요. 예시: {pn} vi Hello world",
			"failed": "번역에 실패했습니다. 다시 시도해 주세요.",
			"loading": "⏳ 번역 중…",
			"invalidLang": "⚠️ \"%1\"은(는) 지원되는 언어 코드가 아닙니다."
		}
	},
	"uid": {
		"description": "Telegram 사용자 ID 보기",
		"guide": "{pn}: 내 사용자 ID 보기\n   {pn} @tag: 태그된 사용자의 ID 보기\n   {pn} <user id>: 해당 ID의 정보 보기\n   해당 사용자의 ID를 보려면 그 사람의 메시지에 이 명령으로 답장하세요",
		"text": {
			"syntaxError": "uid를 보고 싶은 사람을 태그하거나, 본인의 uid를 보려면 비워 두세요"
		}
	},
	"unsend": {
		"description": "봇 메시지 삭제하기. 이 명령으로 메시지에 답장하세요",
		"guide": "{pn}: 삭제할 봇 메시지에 답장하세요",
		"text": {
			"missing": "이 명령으로 봇 메시지에 답장하세요.",
			"notBot": "이 명령으로는 봇 메시지만 삭제할 수 있습니다.",
			"done": "메시지가 삭제되었습니다."
		}
	},
	"update": {
		"description": "git에서 봇을 업데이트하고 재시작하기",
		"guide": "{pn}: git pull 후 재시작하기 (git 저장소가 필요합니다)",
		"text": {
			"notRepo": "이 폴더는 git 저장소가 아닙니다.",
			"updating": "업데이트 중입니다...",
			"updated": "업데이트되었습니다. 재시작 중입니다...",
			"noChanges": "이미 최신 상태입니다."
		}
	},
	"user": {
		"description": "봇 시스템에서 사용자 관리하기",
		"guide": "{pn} [find | -f | search | -s] <name>: 이름으로 사용자 검색하기\n   {pn} [ban | -b] [<user id> | @tag | reply] <reason>: 봇에서 사용자 차단하기\n   {pn} unban [<user id> | @tag | reply]: 사용자 차단 해제하기\n   {pn} info <user id>: 사용자 정보 보기",
		"text": {
			"noUserFound": "❌ \"%1\"와(과) 일치하는 사용자를 찾지 못했습니다.",
			"userFound": "🔎 \"%2\"와(과) 일치하는 사용자 %1명(을) 찾았습니다:\n%3",
			"uidRequired": "사용자 ID가 필요합니다. 사용법: user ban <id> <reason>, 태그 또는 답장.",
			"reasonRequired": "차단 사유가 필요합니다.",
			"userHasBanned": "사용자 [%1 | %2]은(는) 이미 차단되어 있습니다:\n이유: %3\n날짜: %4",
			"userBanned": "사용자 [%1 | %2]을(를) 차단했습니다:\n이유: %3\n날짜: %4",
			"uidRequiredUnban": "차단을 해제하려면 사용자 ID가 필요합니다.",
			"userNotBanned": "사용자 [%1 | %2]은(는) 차단되어 있지 않습니다.",
			"userUnbanned": "사용자 [%1 | %2]의 차단을 해제했습니다.",
			"info": "사용자 %1\n이름: %2\n사용자 이름: %3\nEXP: %4\n코인: %5\n차단됨: %6",
			"menuTitle": "👤 작업을 선택하세요:",
			"btn_find": "🔍 찾기",
			"btn_info": "👤 내 정보",
			"btn_ban": "🚫 차단",
			"btn_unban": "✅ 차단 해제",
			"hint_find": "사용법: {pn} find <keyword>",
			"hint_ban": "사용법: {pn} ban <id> <reason>",
			"hint_unban": "사용법: {pn} unban <id>"
		}
	},
	"warn": {
		"description": "멤버 경고하기. 경고 3회 후 해당 멤버는 채팅에서 차단됩니다",
		"guide": "{pn} @tag <reason>: 멤버 경고하기\n   {pn} list: 경고받은 멤버 보기\n   {pn} listban: 한계까지 경고받아 차단된 멤버 보기\n   {pn} info [@tag | <user id> | reply]: 경고 보기\n   {pn} unban [@tag | <user id> | reply]: 차단 해제 및 경고 초기화하기\n   {pn} unwarn [@tag | <user id> | reply] [<number>]: 경고 1개 제거하기\n   {pn} reset: 모든 경고 데이터 초기화하기",
		"text": {
			"list": "경고받은 멤버:\n%1\n\n자세히 보려면 \"%2warn info\"를 사용하세요.",
			"listBan": "한계까지 경고받아 차단된 멤버:\n%1",
			"listEmpty": "이 채팅에 경고받은 멤버가 없습니다.",
			"listBanEmpty": "이 채팅에 경고로 인해 차단된 멤버가 없습니다.",
			"invalidUid": "유효한 사용자 ID를 입력하세요.",
			"noData": "데이터가 없습니다.",
			"noPermission": "❌ 그룹 관리자만 멤버의 차단을 해제할 수 있습니다.",
			"invalidUid2": "⚠️ 차단을 해제하려면 유효한 사용자 ID를 입력하세요.",
			"notBanned": "⚠️ 사용자 %1은(는) 이 채팅에서 차단되지 않았습니다.",
			"unbanSuccess": "✅ 멤버 [%1 | %2]의 차단을 해제했습니다. 다시 참여할 수 있습니다.",
			"noPermission2": "❌ 그룹 관리자만 경고를 제거할 수 있습니다.",
			"invalidUid3": "⚠️ 사용자 ID를 입력하거나 멤버를 태그하세요.",
			"noData2": "⚠️ 사용자 %1에 대한 경고 데이터가 없습니다.",
			"notEnoughWarn": "❌ 사용자 %1은(는) 경고가 %2개뿐입니다.",
			"unwarnSuccess": "✅ 멤버 [%2 | %3]의 경고 %1을(를) 제거했습니다.",
			"noPermission3": "❌ 그룹 관리자만 경고 데이터를 초기화할 수 있습니다.",
			"resetWarnSuccess": "✅ 경고 데이터가 초기화되었습니다.",
			"noPermission4": "❌ 그룹 관리자만 멤버를 경고할 수 있습니다.",
			"invalidUid4": "⚠️ 경고하려는 멤버를 태그하거나 답장하세요.",
			"warnSuccess": "⚠️ %1을(를) 경고했습니다 (경고 %2)\n- ID: %3\n- 이유: %4\n- 시간: %5\n이 멤버는 경고 한계에 도달하여 차단되었습니다. 차단을 해제하려면 \"%6warn unban <id>\"를 사용하세요.",
			"warnSuccess2": "⚠️ %1을(를) 경고했습니다 (경고 %2)\n- ID: %3\n- 이유: %4\n- 시간: %5\n경고 %6개가 더 있으면 이 멤버가 차단됩니다.",
			"noPermission5": "⚠️ 차단된 멤버를 제거하려면 봇에 관리자 권한이 필요합니다.",
			"hasBanned": "⚠️ 다음 멤버는 이미 경고로 인해 차단되었습니다:\n%1",
			"failedKick": "⚠️ 다음 멤버 제거에 실패했습니다:\n%1",
			"userNotInGroup": "⚠️ 사용자 \"%1\"은(는) 이 채팅에 없습니다.",
			"infoLine": "%1 (%2): 경고 %3개",
			"menu": "⚠️ 경고 관리\n확인할 목록을 선택하세요.",
			"btnListWarned": "📋 경고된 멤버",
			"btnListBan": "🚫 한도 도달"
		}
	},
	"weather": {
		"description": "도시의 날씨 보기",
		"guide": "{pn} <city>: 상세 날씨 + 5일 예보 카드",
		"text": {
			"missing": "도시 이름을 입력하세요.",
			"notConfigured": "날씨가 설정되지 않았습니다. config.json에서 externalApis.openWeatherApiKey를 설정하세요.",
			"failed": "날씨를 가져오지 못했습니다. 도시 이름을 확인하세요.",
			"report": "🌤️ %1, %2의 날씨\n%3\n기온: %4°C (체감 온도: %5°C)\n습도: %6%\n풍속: %7 m/s",
			"condClear": "맑음",
			"condCloudy": "흐림",
			"condFog": "안개",
			"condDrizzle": "이슬비",
			"condRain": "비",
			"condSnow": "눈",
			"condThunder": "천둥번개",
			"lblHumidity": "습도",
			"lblWind": "바람",
			"lblPressure": "기압",
			"lblSunrise": "일출",
			"lblSunset": "일몰",
			"lblAir": "대기질",
			"lblFeels": "체감",
			"aqiGood": "좋음",
			"aqiModerate": "보통",
			"aqiUsG": "민감군 주의",
			"aqiUnhealthy": "나쁨",
			"aqiVeryUnhealthy": "매우 나쁨",
			"aqiHazardous": "위험",
			"forecastTitle": "📅 5일 예보",
			"rainChance": "💧 %1%",
			"forecastDayLine": "%1: %2° / %3° (%4)",
			"cityKathmandu": "카트만두",
			"citySeoul": "서울",
			"cityLondon": "런던",
			"cityNewYork": "뉴욕",
			"cityTokyo": "도쿄"
		}
	},
	"__categories": {
		"admin": "관리자",
		"config": "설정",
		"owner": "소유자",
		"info": "정보",
		"media": "미디어",
		"game": "게임",
		"economy": "경제",
		"rank": "랭크",
		"ai": "AI",
		"image": "이미지",
		"utility": "유틸리티"
	},
	"duckai": {
		"description": "AI 어시스턴트와 채팅하기",
		"guide": "{pn} <prompt>: AI와 대화하기 (답장에 답장해 이어하기)\n{pn} model: 모델 선택\n{pn} reset: 대화 초기화\n팁: 메시지마다 모델을 고르려면 --model:<name>을 붙이세요",
		"text": {
			"missing": "prompt를 입력해 주세요.",
			"notConfigured": "AI 채팅이 설정되어 있지 않습니다. config.json에서 externalApis.openAiApiKey, openAiBaseUrl, openAiModel을 설정해 주세요.",
			"failed": "AI 요청에 실패했습니다. 다시 시도해 주세요.",
			"reset": "대화가 초기화되었습니다.",
			"chooseModel": "🤖 모델을 선택하세요:",
			"currentModel": "현재 모델: %1",
			"modelSet": "모델이 설정되었습니다: %1",
			"modelNotFound": "\"%1\" 모델을 찾을 수 없습니다. /gpt model을 사용해 선택하세요.",
			"rateLimited": "⏳ AI가 요청 제한 상태입니다 — 잠시 후 다시 시도하세요.",
			"thinkingLabel": "💭 *생각 중*"
		}
	},
	"patro": {
		"description": "오늘의 네팔 달력(파트로)을 보여줍니다: BS 날짜, AD 날짜, 요일, 티티, 축제 등.",
		"guide": "{pn} — 오늘의 네팔 파트로를 확인합니다 (날짜 인수는 아직 지원되지 않음).",
		"text": {
			"loading": "⏳ 오늘의 네팔 파트로를 불러오는 중입니다…",
			"failed": "❌ 네팔 달력을 지금 불러올 수 없습니다. 나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
			"todayOnly": "📅 네팔 파트로는 현재 오늘 날짜만 표시합니다. 날짜 인수 없이 명령어를 실행해 주세요.",
			"title": "네팔 파트로 — 오늘",
			"bsDate": "BS 날짜",
			"adDate": "AD 날짜",
			"weekday": "요일",
			"tithi": "티티",
			"event": "축제 / 행사",
			"holiday": "공휴일",
			"btnRefresh": "🔄 새로고침"
		}
	},
	"apiinfo": {
		"description": "호스팅된 API 상태 및 라우트 디렉터리 표시",
		"guide": "{pn}: API 상태, 가동 시간, 메모리 및 라우트 표시",
		"text": {
			"loading": "⏳ API를 확인하는 중입니다...",
			"title": "🌐 API 정보",
			"unknown": "알 수 없음",
			"status": "상태: %1",
			"uptime": "가동 시간: %1",
			"environment": "환경: %1",
			"nodeVersion": "Node.js: %1",
			"memory": "메모리 (MB): RSS %1 · 힙 사용량 %2 · 힙 전체 %3",
			"cache": "캐시: 키 %1개 · 적중률 %2",
			"healthFailed": "⚠️ 상태 검사 실패: %1",
			"version": "API 버전: %1",
			"routesTitle": "라우트 (%1):",
			"routesUnavailable": "라우트를 사용할 수 없음: %1",
			"btnRefresh": "🔄 새로고침"
		}
	},
	"igdl": {
		"description": "인스타그램 동영상, 릴스 또는 사진 다운로드",
		"guide": "{pn} <인스타그램 게시물/릴스/사진 url>: 미디어 다운로드\n   {pn} (링크가 담긴 메시지에 답장): 답장한 링크에서 다운로드",
		"text": {
			"loading": "⏳ 인스타그램 미디어를 다운로드 중입니다. 잠시만 기다려 주세요...",
			"missingUrl": "⚠️ | 인스타그램 게시물/릴스/사진 링크를 입력하거나 링크가 담긴 메시지에 답장해 주세요.",
			"noMedia": "⚠️ | 해당 링크에서 미디어를 추출할 수 없습니다. 게시물이 공개 상태인지 확인해 주세요.",
			"failed": "❌ | 인스타그램 미디어 다운로드에 실패했습니다. 나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ | 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
			"linksTitle": "📥 | 다운로드 링크:\n%1",
			"openSource": "🔗 Instagram에서 열기"
		}
	},
	"fbdl": {
		"description": "페이스북 동영상 또는 릴스 다운로드",
		"guide": "{pn} <페이스북 동영상/릴스 url>: 동영상 다운로드\n   {pn} (링크가 담긴 메시지에 답장): 답장한 링크에서 다운로드",
		"text": {
			"loading": "⏳ 페이스북 동영상을 다운로드 중입니다. 잠시만 기다려 주세요...",
			"missingUrl": "⚠️ | 페이스북 동영상/릴스 링크를 입력하거나 링크가 담긴 메시지에 답장해 주세요.",
			"noMedia": "⚠️ | 해당 링크에서 미디어를 추출할 수 없습니다. 게시물이 공개 상태인지 확인해 주세요.",
			"failed": "❌ | 페이스북 동영상 다운로드에 실패했습니다. 나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ | 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
			"linksTitle": "📥 | 다운로드 링크:\n%1",
			"typeVideo": "🎬 동영상",
			"typePhoto": "🖼️ 사진",
			"qualityLine": "화질: %1",
			"downloadBtn": "⬇️ %1",
			"openSource": "🔗 Facebook에서 열기",
			"sentToast": "전송됨!",
			"sendFailed": "이 미디어를 보내지 못했습니다.",
			"linkFallback": "⚠️ 미디어를 업로드하지 못했습니다. 직접 링크:\n%1"
		}
	},
	"tikdl": {
		"description": "워터마크 없는 TikTok 동영상 또는 사진 게시물 다운로드",
		"guide": "{pn} <TikTok URL>: 동영상(워터마크 없음) 또는 사진 다운로드\n   {pn}: TikTok 링크가 포함된 메시지에 답장",
		"text": {
			"loading": "⏳ TikTok 미디어를 가져오는 중입니다. 잠시만 기다려 주세요...",
			"missingUrl": "⚠️ TikTok URL을 입력하거나 TikTok 링크가 포함된 메시지에 답장해 주세요.\n예시: {pn} https://www.tiktok.com/@user/video/1234567890",
			"noMedia": "❌ 이 TikTok 링크에서 다운로드할 수 있는 미디어를 찾을 수 없습니다. 게시물이 공개 상태인지 확인해 주세요.",
			"failed": "❌ 이 TikTok 미디어를 다운로드하지 못했습니다.\n%1",
			"rateLimited": "⏳ 지금 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
			"linksOnly": "다운로드 링크입니다:\n%1"
		}
	},
	"pindl": {
		"description": "Pinterest 핀에서 이미지 또는 동영상 다운로드",
		"guide": "{pn} <Pinterest URL>: 이미지 또는 동영상 다운로드\n   {pn}: Pinterest 링크가 포함된 메시지에 답장",
		"text": {
			"loading": "⏳ Pinterest 미디어를 가져오는 중입니다. 잠시만 기다려 주세요...",
			"missingUrl": "⚠️ Pinterest URL을 입력하거나 Pinterest 링크가 포함된 메시지에 답장해 주세요.\n예시: {pn} https://www.pinterest.com/pin/1234567890/",
			"noMedia": "❌ 이 Pinterest 링크에서 다운로드할 수 있는 미디어를 찾을 수 없습니다. URL이 올바른지 확인해 주세요.",
			"failed": "❌ 이 Pinterest 미디어를 다운로드하지 못했습니다.\n%1",
			"rateLimited": "⏳ 지금 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
			"linksOnly": "다운로드 링크입니다:\n%1",
			"typeVideo": "🎬 동영상",
			"typePhoto": "🖼️ 사진",
			"qualityLine": "화질: %1",
			"downloadBtn": "⬇️ %1",
			"openSource": "🔗 Pinterest에서 열기",
			"sentToast": "전송됨!",
			"sendFailed": "이 미디어를 보내지 못했습니다.",
			"linkFallback": "⚠️ 미디어를 업로드하지 못했습니다. 직접 링크:\n%1"
		}
	},
	"spotifydl": {
		"description": "Spotify 트랙을 오디오로 다운로드",
		"guide": "{pn} <spotify_url>: Spotify 트랙 다운로드 (또는 링크가 있는 메시지에 답장)",
		"text": {
			"missingUrl": "⚠️ Spotify 트랙 URL을 입력하거나, URL이 포함된 메시지에 답장해 주세요.\n사용법: {pn} <spotify_url>",
			"loading": "⏳ Spotify 트랙을 다운로드 중입니다. 잠시 기다려 주세요...",
			"caption": "🎵 %1",
			"artist": "👤 아티스트: %1",
			"album": "💿 앨범: %1",
			"duration": "⏱️ 길이: %1",
			"noMedia": "⚠️ 이 트랙의 직접 다운로드 링크를 찾지 못했습니다.",
			"linkFallback": "⚠️ 파일을 직접 보낼 수 없습니다 (Telegram 제한: 50MB). 아래에서 다운로드하세요:\n%1",
			"failed": "❌ 트랙 다운로드에 실패했습니다. %1",
			"unknownError": "나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ 요청이 너무 많습니다 — 잠시 후 다시 시도해 주세요."
		}
	},
	"scdl": {
		"description": "SoundCloud 트랙을 오디오로 다운로드",
		"guide": "{pn} <soundcloud_url>: SoundCloud 트랙 다운로드 (또는 링크가 있는 메시지에 답장)",
		"text": {
			"missingUrl": "⚠️ SoundCloud 트랙 URL을 입력하거나, URL이 포함된 메시지에 답장해 주세요.\n사용법: {pn} <soundcloud_url>",
			"loading": "⏳ SoundCloud 트랙을 다운로드 중입니다. 잠시 기다려 주세요...",
			"caption": "🎵 %1",
			"artist": "👤 아티스트: %1",
			"duration": "⏱️ 길이: %1",
			"quality": "🎚️ 음질: %1",
			"noMedia": "⚠️ 이 트랙의 직접 다운로드 링크를 찾지 못했습니다.",
			"linkFallback": "⚠️ 파일을 직접 보낼 수 없습니다 (Telegram 제한: 50MB). 아래에서 다운로드하세요:\n%1",
			"failed": "❌ 트랙 다운로드에 실패했습니다. %1",
			"unknownError": "나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ 요청이 너무 많습니다 — 잠시 후 다시 시도해 주세요.",
			"formats": "🎧 포맷: %1",
			"kbps320": "🔥 320kbps 제공됨",
			"btnDownload": "⬇️ 다운로드",
			"btnOpenSource": "🔗 SoundCloud에서 열기"
		}
	},
	"teradl": {
		"description": "TeraBox 공유 링크에서 파일 다운로드",
		"guide": "{pn} <terabox_url>: TeraBox 파일 다운로드 (또는 링크가 있는 메시지에 답장)",
		"text": {
			"missingUrl": "⚠️ TeraBox 링크를 입력하거나, 링크가 포함된 메시지에 답장해 주세요.\n사용법: {pn} <terabox_url>",
			"loading": "⏳ TeraBox 파일을 가져오는 중입니다. 잠시 기다려 주세요...",
			"caption": "📁 %1",
			"fileName": "📄 파일: %1",
			"size": "💾 크기: %1",
			"duration": "⏱️ 길이: %1",
			"filesFound": "📁 %1\n\n총 파일: %2\n\n%3",
			"foldersCount": "📂 폴더: %1",
			"noMedia": "⚠️ 이 공유의 직접 다운로드 링크를 찾지 못했습니다.",
			"linkFallback": "⚠️ 파일을 직접 보낼 수 없습니다 (Telegram 제한: 50MB). 아래에서 다운로드하세요:\n%1",
			"failed": "❌ TeraBox 링크를 가져오지 못했습니다. %1",
			"unknownError": "나중에 다시 시도해 주세요.",
			"rateLimited": "⚠️ 요청이 너무 많습니다 — 잠시 후 다시 시도해 주세요.",
			"filePath": "📁 경로: %1",
			"typeLine": "🎞 유형: %1",
			"quality": "🎞 화질: %1",
			"totalFilesLine": "📦 총 파일: %1",
			"btnDownload": "⬇️ 다운로드",
			"btnStream": "▶️ 스트리밍",
			"btnOpenShare": "🌐 TeraBox에서 열기",
			"btnSendFile": "📤 파일을 여기로 전송",
			"sentToast": "전송됨!",
			"sendFailed": "파일을 전송하지 못했습니다.",
			"pageLine": "페이지 %1/%2",
			"btnSendAll": "📤 모두 여기로 전송",
			"showingFiles": "%2개 중 %1개 파일 표시 중.",
			"btnZip": "🗜 ZIP 다운로드"
		}
	},
	"ss": {
		"description": "웹페이지 스크린샷 찍기",
		"guide": "{pn} <url>",
		"text": {
			"loading": "⏳ 스크린샷 촬영 중…",
			"missingUrl": "⚠️ URL을 입력하세요.\n💡 사용법: {pn} <url>",
			"failed": "⚠️ 스크린샷 촬영 중 오류가 발생했습니다."
		}
	},
	"wiki": {
		"description": "Wikipedia에서 주제 정보 가져오기",
		"guide": "{pn} <query>",
		"text": {
			"loading": "🔎 Wikipedia 검색 중…",
			"failed": "Wikipedia에서 \"%1\"에 대한 정보를 찾을 수 없습니다.",
			"chooseArticle": "어떤 문서인가요?",
			"wikiSource": "🔗 %1"
		}
	},
	"quiz": {
		"description": "퀴즈 게임 플레이",
		"guide": "{pn} [카테고리]",
		"text": {
			"failed": "퀴즈 문제를 불러오지 못했습니다. 나중에 다시 시도하세요.",
			"correctMsg": "🎉 정답입니다, %1님! %2 코인을 획득했습니다.",
			"wrongMsg": "❌ 틀린 답입니다, 다시 시도하세요!",
			"timeoutMsg": "⏰ 시간 종료! 정답: %1"
		}
	}
};
