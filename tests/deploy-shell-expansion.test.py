"""Exercise the real SSH command renderer with nonempty positional arguments."""
import hashlib
from pathlib import Path
import re
import shlex
import subprocess
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/deploy-local.sh'
DIGEST = hashlib.sha256(b'fixture').hexdigest()


class SshExpansionTest(unittest.TestCase):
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


if __name__ == '__main__':
    unittest.main()
