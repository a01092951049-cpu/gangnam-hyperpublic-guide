강남 하이퍼블릭 가이드 / Cloudflare Pages 배포
1. 이 폴더의 전체 내용을 새 GitHub 저장소에 업로드합니다.
2. Cloudflare Pages에서 Git 저장소 연결, 프로젝트명 gangnam-hyperpublic-guide (가능 여부 확인), 프레임워크 None, 빌드 명령 비움, 출력 디렉터리 public 설정.
3. Cloudflare D1 데이터베이스 생성 후 콘솔에서 schema.sql의 SQL 실행.
4. Pages 프로젝트 Settings > Bindings에서 D1 바인딩 이름 DB 설정. 환경 변수/Secret ADMIN_PASSWORD에 강력한 비밀번호 등록. 재배포.
5. /admin.html 에서 비밀번호 입력 후 정보 저장. 다른 브라우저에서 반영 확인.
기본 6개 업소 및 엘리트 기존 홈페이지 링크 포함. 가격은 미확인. 관리자 인증은 저장 API에 적용되며 관리자 화면 자체는 공개 상태입니다. 추가 업소의 독립 HTML은 별도 생성 필요. 사진, 다중 영업진, 게시판, 사이트맵은 미구현. 상세 페이지는 정보 확인 전 noindex 유지. 실제 Cloudflare 배포 및 D1 테스트 필요.
