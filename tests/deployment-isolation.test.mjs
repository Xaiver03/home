import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const rootUrl = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, rootUrl), 'utf8');

test('personal-site deploy scripts are locked to /opt/home', async () => {
  const localDeploy = await read('scripts/deploy-local.sh');
  const [serverDeploy, wrapper] = await Promise.all([read('scripts/deploy.sh'), read('deploy.sh')]);
  const workflow = await read('.github/workflows/deploy.yml');

  assert.match(localDeploy, /DEPLOY_SITE_ID="personal-home"/);
  assert.match(localDeploy, /EXPECTED_REMOTE_DIR="\/opt\/home"/);
  assert.match(localDeploy, /verify_remote_target/);
  assert.match(localDeploy, /atomic_release\.py/);
  assert.match(localDeploy, /ATOMIC_RELEASE_RUNNER_SHA256/);
  assert.match(localDeploy, /atomic-release-policy\.json/);
  assert.match(localDeploy, /--recipe-commit/);
  assert.match(localDeploy, /COPYFILE_DISABLE=1 tar/);
  assert.match(localDeploy, /--no-xattrs/);
  assert.doesNotMatch(localDeploy, /bash deploy\.sh/);

  assert.match(serverDeploy, /DEPLOY_SITE_ID="personal-home"/);
  assert.match(serverDeploy, /REPO_DIR="\/opt\/home"/);
  assert.match(serverDeploy, /verify_deploy_target/);
  const skipBuildIndex = serverDeploy.indexOf('if [ "$SKIP_BUILD" = true ]; then');
  const fetchIndex = serverDeploy.indexOf('git fetch origin --quiet');
  assert.ok(skipBuildIndex >= 0 && skipBuildIndex < fetchIndex, '本地上传模式必须在 Git 拉取前直接进入跳过分支');
  assert.match(serverDeploy, /跳过 Git 同步和构建步骤/);
  assert.match(serverDeploy, /制品复用模式：不安装或更新任何运行依赖/);
  assert.match(serverDeploy, /制品复用模式：保留 ask-api 现有运行依赖，不执行 npm install/);
  assert.match(serverDeploy, /caddy-edge\.service/);
  assert.match(serverDeploy, /caddy-edge validate --config \/etc\/caddy\/Caddyfile --adapter caddyfile/);
  assert.match(serverDeploy, /systemctl reload caddy-edge\.service/);
  assert.match(serverDeploy, /未找到活动的 caddy-edge\.service 或 nginx\.service/);
  assert.doesNotMatch(serverDeploy, /\/opt\/x-creative-team/);
  assert.match(wrapper, /scripts\/deploy\.sh/);

  assert.match(workflow, /scripts\/deploy-local\.sh --prepare/);
  assert.match(workflow, /scripts\/deploy-local\.sh --onlyapply/);
  assert.match(workflow, /HOME_RECIPE_COMMIT/);
  assert.match(workflow, /operation/);
  assert.match(workflow, /home-production-ssh-preflight/);
  assert.match(workflow, /ssh-keygen -y -f/);
  assert.match(workflow, /actions\/upload-artifact@v4/);
  assert.doesNotMatch(workflow, /PRODUCTION_KEY.*GITHUB_ENV/);
  assert.doesNotMatch(workflow, /bash deploy\.sh(?! --skip-build --artifact-only)/);
  assert.doesNotMatch(workflow, /\/opt\/x-creative-team/);
});

test('personal-site local deploy requires an explicit operation before connecting', () => {
  const result = spawnSync('bash', ['scripts/deploy-local.sh'], {
    cwd: new URL('../', import.meta.url),
    encoding: 'utf8',
    env: {
      ...process.env,
      DEPLOY_REMOTE_DIR: '/opt/x-creative-team/current',
      DEPLOY_SSH_HOST: 'invalid',
      DEPLOY_SSH_USER: 'invalid',
    },
  });

  assert.equal(result.status, 2);
  assert.match(result.stderr, /默认不构建或部署/);
});
