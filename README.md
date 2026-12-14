# htmldrop

HTML 파일을 올리면 바로 웹페이지가 되는 사이트입니다. 회원가입 없이 누구나 올릴 수 있고,
올린 페이지는 이 사이트 안의 세부 링크(`/p/이름`)로 열립니다.

사이트: https://ssulsdays-cyber.github.io/htmldrop/

## 구성

- `index.html`, `app.js`: 메인 화면. 위에서 파일을 올리고, 아래에서 올라온 페이지를 쭉 내려가며 봅니다.
- `404.html`: 세부 링크(`/p/이름`)를 여는 화면. 저장된 HTML을 불러와 격리된 틀 안에 보여 줍니다.
- `config.js`: Supabase 연결 정보. 비어 있으면 예시(데모) 모드로 동작합니다.
- `supabase-setup.sql`: Supabase에 한 번 실행하는 설정.
- `p/`: 예시 페이지(데모 모드에서만 목록에 보입니다).

별도 서버는 없습니다. HTML은 Supabase(무료) 표 `pages`에 저장됩니다.

## 연결 방법

1. https://supabase.com 에서 가입하고 새 프로젝트를 만듭니다.
2. SQL Editor에 `supabase-setup.sql` 내용을 붙여 넣고 Run 합니다.
3. Project URL과 Publishable key(또는 anon public key)를 `config.js`에 넣습니다.

## 관리

- 올라온 페이지 삭제: Supabase 대시보드의 Table Editor에서 `pages` 표의 해당 줄을 지웁니다.
- 제한: HTML 파일만, 한 파일 400KB 이하, 한 번에 여러 개 가능(개수 제한 없음). 올린 뒤 수정과 삭제는 방문자가 할 수 없습니다.
