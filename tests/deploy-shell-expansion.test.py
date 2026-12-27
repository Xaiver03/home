"""Exercise the real SSH command renderer with nonempty positional arguments."""
import hashlib
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/deploy-local.sh'
DIGEST = hashlib.sha256(b'fixture').hexdigest()


class SshExpansionTest(unittest.TestCase):
    def test_atomic_runner_defaults_to_reviewed_shared_client(self):
        source = SCRIPT.read_text()
        self.assertIn('b5c3ae23ef81ec21788a3f43c63e81ccc15299bc', source)
        self.assertIn('c0d50879bf0eb6418daee8bb1f32747d1e3cd6a05c5c064452773a9aeac69fda', source)
        self.assertIn('ATOMIC_RELEASE_RUNNER_REMOTE="${ATOMIC_RELEASE_RUNNER_REMOTE:-$ATOMIC_RELEASE_RUNNER_DEFAULT}"', source)

    def test_only_blog_frontend_opted_into_trusted_live_symlinks(self):
        policy = json.loads((SCRIPT.parents[1] / 'deploy/atomic-release-policy.json').read_text())
        flags = {component['name']: component.get('allow_internal_symlinks', False)
                 for component in policy['components']}
        self.assertEqual(flags, {'homepage': False, 'blog-admin': False, 'blog-frontend': True})
        source = SCRIPT.read_text()
        self.assertIn('find "$ARTIFACT_DIR/apps/homepage/dist" "$ARTIFACT_DIR/apps/blog-admin/dist" "$ARTIFACT_DIR/apps/blog-frontend/.output" -type l', source)
        self.assertIn('制品包含软链接', source)
        self.assertIn('for i in $(seq 1 30)', json.dumps(policy))
        self.assertIn("curl --noproxy '*'", json.dumps(policy))

    def test_loopback_health_retries_first_failure_then_success_and_fails_closed(self):
        policy = json.loads((SCRIPT.parents[1] / 'deploy/atomic-release-policy.json').read_text())
        command = policy['health_commands'][1][2]
        with tempfile.TemporaryDirectory() as temporary:
            fake_bin = Path(temporary) / 'bin'
            fake_bin.mkdir()
            calls = Path(temporary) / 'calls'
            fake_curl = fake_bin / 'curl'
            fake_curl.write_text(
                '#!/bin/sh\n'
                'n=0; [ -f "$CALLS" ] && n=$(cat "$CALLS"); n=$((n+1)); printf "%s" "$n" > "$CALLS"\n'
                '[ "$n" -ge "${PASS_AT:-999}" ]\n', encoding='utf-8')
            fake_curl.chmod(0o755)
            fast = command.replace('seq 1 30', 'seq 1 3').replace('sleep 1', 'sleep 0')
            env = {**os.environ, 'PATH': str(fake_bin) + ':' + os.environ['PATH'], 'CALLS': str(calls), 'PASS_AT': '2'}
            success = subprocess.run(['bash', '-c', fast], env=env, capture_output=True, text=True)
            self.assertEqual(success.returncode, 0, success.stderr)
            self.assertEqual(calls.read_text(), '2')
            calls.unlink()
            env['PASS_AT'] = '999'
            failed = subprocess.run(['bash', '-c', fast], env=env, capture_output=True, text=True)
            self.assertNotEqual(failed.returncode, 0)
            self.assertEqual(calls.read_text(), '3')

    def rendered(self):
        source = SCRIPT.read_text()
        start = source.rindex('ssh "${SSH_ARGS[@]}"')
        fragment = source[start:]
        if '\necho ' in fragment:
            fragment = fragment.split('\necho ', 1)[0]
        values = {
            'DEPLOY_SSH_USER': 'ubuntu', 'DEPLOY_SSH_HOST': 'fixture-alias',
            'RELEASE_DIR': '/var/lib/xiaoli-releases/fixture',
            'REMOTE_ARCHIVE': '/home/ubuntu/.cache/fixture/archive.tar.gz',
            'REMOTE_MANIFEST': '/home/ubuntu/.cache/fixture/manifest.json',
            'REMOTE_POLICY': '/home/ubuntu/.cache/fixture/policy.json',
            'COMMIT': 'a' * 40, 'SHA256': DIGEST, 'MANIFEST_SHA256': DIGEST,
            'POLICY_SHA256': DIGEST, 'ATOMIC_RELEASE_RUNNER_SHA256': DIGEST,
            'ARTIFACT_DIR': '/fixture/' + 'b' * 64, 'ARTIFACT_ID': 'b' * 64,
            'ATOMIC_RELEASE_RUNNER_REMOTE': '/opt/xiaoli/shared-clients/fixture/scripts/atomic_release.py',
        }
        prefix = 'set -euo pipefail\nset -- --onlyapply --commit=fixture\nSSH_ARGS=(-o BatchMode=yes)\n'
        prefix += '\n'.join(key + '=' + shlex.quote(value) for key, value in values.items())
        prefix += '\nssh(){ printf "%s" "${!#}"; }\n'
        result = subprocess.run(['bash', '-c', prefix + fragment], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout

    def function(self, name):
        source = SCRIPT.read_text()
        begin = source.index(name + "() {")
        return source[begin:source.index("\n}", begin) + 2]

    def test_receiver_path_is_a_full_commit_not_shell_text(self):
        function = self.function("validate_atomic_runner")
        valid = "/opt/xiaoli/shared-clients/b5c3ae23ef81ec21788a3f43c63e81ccc15299bc/scripts/atomic_release.py"
        invalid = ["/opt/xiaoli/shared-clients/x'; printf INJECTED; echo '/scripts/atomic_release.py",
                   valid.replace("b5c3ae23ef81ec21788a3f43c63e81ccc15299bc", "b5c3ae23ef81ec21788a3f43c63e81ccc15299b"), valid + "\n",
                   valid.replace("b5c3ae23ef81ec21788a3f43c63e81ccc15299bc", "../escape")]
        for value in [valid, *invalid]:
            result = subprocess.run(['bash', '-c', function + "\nvalidate_atomic_runner"],
                env={**os.environ, "ATOMIC_RELEASE_RUNNER_REMOTE": value,
                     "ATOMIC_RELEASE_RUNNER_SHA256": "c0d50879bf0eb6418daee8bb1f32747d1e3cd6a05c5c064452773a9aeac69fda",
                     "ATOMIC_RELEASE_RUNNER_DEFAULT": valid,
                     "ATOMIC_RELEASE_RUNNER_SHA_DEFAULT": "c0d50879bf0eb6418daee8bb1f32747d1e3cd6a05c5c064452773a9aeac69fda"}, capture_output=True, text=True)
            self.assertEqual(result.returncode == 0, value == valid, result.stderr)
            self.assertNotIn("INJECTED", result.stdout)

    def test_unsupported_transport_fails_before_ssh(self):
        function = self.function("validate_sync_transport")
        for key in ("DEPLOY_SSH_PORT", "DEPLOY_SSH_KEY"):
            with tempfile.TemporaryDirectory() as temporary:
                calls = Path(temporary) / "ssh-called"
                env = {name: value for name, value in os.environ.items()
                       if name not in ("DEPLOY_SSH_PORT", "DEPLOY_SSH_KEY")}
                env.update({key: "unsupported", "DEPLOY_SSH_HOST": "fixture",
                            "DEPLOY_SSH_USER": "ubuntu", "CALLS": str(calls)})
                result = subprocess.run(['bash', '-c',
                    'ssh(){ printf called >> "$CALLS"; return 93; };\n' + function + "\nvalidate_sync_transport"],
                    env=env, capture_output=True, text=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse(calls.exists(), "transport refusal must precede every SSH call")
        source = SCRIPT.read_text()
        if "\nverify_remote_target\n" in source:
            self.assertLess(source.index("\nvalidate_sync_transport\n"), source.index("\nverify_remote_target\n"))

    def test_positional_arguments_cannot_enter_remote_checksum_program(self):
        rendered = self.rendered()
        self.assertNotIn('--onlyapply', rendered)
        self.assertNotIn('--commit=fixture', rendered)
        syntax = subprocess.run(['bash', '-n'], input=rendered, capture_output=True, text=True)
        self.assertEqual(syntax.returncode, 0, syntax.stderr)

    def test_rendered_checksum_pipelines_execute(self):
        rendered = self.rendered()
        commands = re.findall(r'test "\$\((sudo -n sha256sum [^\n]+)\)" = \'([0-9a-f]{64})\';', rendered)
        self.assertEqual(len(commands), 4)
        for pipeline, expected in commands:
            prefix = 'set -euo pipefail\nROOT_ARCHIVE=/fixture/a; ROOT_MANIFEST=/fixture/m; ROOT_POLICY=/fixture/p\n'
            prefix += 'sudo(){ [ "$1 $2" = "-n sha256sum" ] || return 93; printf "%s  fixture-path\\n" ' + shlex.quote(DIGEST) + '; }\n'
            result = subprocess.run(['bash', '-c', prefix + pipeline], text=True, capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout.strip(), expected)

    def test_dry_run_message_survives_fullwidth_punctuation_under_nounset(self):
        source = SCRIPT.read_text()
        line = next(line for line in source.splitlines() if '[dry-run] 已验证' in line)
        command = 'set -u; COMMIT=' + 'a' * 40 + '; RECIPE_COMMIT=' + 'b' * 40 + '; ARTIFACT_DIR=/fixture/' + 'c' * 64 + '; ' + line.strip()
        result = subprocess.run(['bash', '-c', command], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('/fixture/' + 'c' * 64, result.stdout)


if __name__ == '__main__':
    unittest.main()
