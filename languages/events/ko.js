// 중앙 이벤트 언어 설정 (Goat-Bot-V2 스타일).
// 이벤트 파일 안의 `langs`가 우선합니다. 거기에 없는 키는 여기의 `text`로
// 대체됩니다. 편집 후 봇을 재시작하세요.
module.exports = {
	checkwarn: {
		text: {
			warn: "멤버 %1님이 경고 한계에 도달해 이 채팅에서 차단되었습니다.\n- 이름: %1\n- ID: %2\n- 차단을 해제하려면 \"%3warn unban <id>\"를 사용하세요",
			needPermission: "차단된 멤버를 제거하려면 봇에게 관리자 권한이 필요합니다."
		}
	},
	leave: {
		text: {
			session1: "아침",
			session2: "점심",
			session3: "오후",
			session4: "저녁",
			leaveType1: "그룹을 떠났습니다",
			leaveType2: "그룹에서 제거되었습니다",
			defaultLeaveMessage: "{userName}님이 {type} 그룹에서"
		}
	},
	logsbot: {
		text: {
			title: "====== 봇 로그 ======",
			added: "\n✅\n이벤트: 봇이 새 그룹에 추가되었습니다\n- 추가한 사람: %1",
			kicked: "\n❌\n이벤트: 봇이 그룹에서 제거되었습니다\n- 제거한 사람: %1",
			footer: "\n- 사용자 ID: %1\n- 그룹: %2\n- 그룹 ID: %3\n- 시간: %4"
		}
	},
	welcome: {
		text: {
			session1: "아침",
			session2: "점심",
			session3: "오후",
			session4: "저녁",
			welcomeMessage: "그룹에 저를 추가해 주셔서 감사합니다!\n봇 접두사: %1\n모든 명령을 보려면 %1help를 입력하세요.",
			multiple1: "당신을",
			multiple2: "여러분을",
			defaultWelcomeMessage: "안녕하세요 {userName}님.\n그룹 {boxName}에 {multiple} 환영합니다\n즐거운 {session} 보내세요 😊"
		}
	}
};
