pipeline {
    agent { label 'linux-docker' }

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
        timeout(time: 25, unit: 'MINUTES')
    }

    parameters {
        string(name: 'DOCKERHUB_NAMESPACE', defaultValue: '', trim: true, description: 'Docker Hub ID có quyền push.')
    }

    environment {
        CONTAINER_NAME = 'devops-lab08-cd'
        LOCAL_IMAGE = "devops-lab08-app:${BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    if (!(params.DOCKERHUB_NAMESPACE ==~ /[a-z0-9][a-z0-9_-]{1,29}/)) {
                        error('Điền Docker Hub namespace hợp lệ.')
                    }
                    env.REMOTE_IMAGE = "docker.io/${params.DOCKERHUB_NAMESPACE}/devops-lab08-app"
                }
            }
        }
        stage('Docker Build') {
            steps {
                sh 'docker build --target production --tag "$LOCAL_IMAGE" .'
            }
        }
        stage('Docker Scan') {
            steps {
                sh '''
                    set -eu
                    test "$(docker image inspect --format '{{.Config.User}}' "$LOCAL_IMAGE")" = node
                    docker run --rm "$LOCAL_IMAGE" node --check server.js
                    docker image ls "$LOCAL_IMAGE"
                '''
            }
        }
        stage('Push to Registry') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'lab08-dockerhub', usernameVariable: 'DOCKERHUB_USER', passwordVariable: 'DOCKERHUB_TOKEN')]) {
                    sh '''
                        set +x
                        set -eu
                        DOCKER_CONFIG=$(mktemp -d)
                        export DOCKER_CONFIG
                        trap 'docker logout docker.io >/dev/null 2>&1 || true; rm -rf "$DOCKER_CONFIG"' EXIT
                        printf '%s' "$DOCKERHUB_TOKEN" | docker login docker.io --username "$DOCKERHUB_USER" --password-stdin
                        docker tag "$LOCAL_IMAGE" "$REMOTE_IMAGE:$BUILD_NUMBER"
                        docker tag "$LOCAL_IMAGE" "$REMOTE_IMAGE:latest"
                        docker push "$REMOTE_IMAGE:$BUILD_NUMBER"
                        docker push "$REMOTE_IMAGE:latest"
                        docker pull "$REMOTE_IMAGE:$BUILD_NUMBER"
                    '''
                }
            }
        }
        stage('Deploy Container') {
            steps {
                sh '''
                    set -eu
                    if docker container inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
                        docker rm -f "$CONTAINER_NAME"
                    fi
                    docker run -d --name "$CONTAINER_NAME" --restart unless-stopped \\
                        -p 127.0.0.1:3000:3000 "$REMOTE_IMAGE:$BUILD_NUMBER"
                '''
            }
        }
        stage('Verify Deploy') {
            steps {
                sh '''
                    set -eu
                    for attempt in $(seq 1 20); do
                        status=$(docker inspect --format '{{.State.Health.Status}}' "$CONTAINER_NAME")
                        if [ "$status" = healthy ]; then
                            docker exec "$CONTAINER_NAME" node -e "fetch('http://127.0.0.1:3000/').then(async r => { if (!r.ok) throw new Error(r.status); console.log(await r.text()); }).catch(e => { console.error(e); process.exit(1); });"
                            exit 0
                        fi
                        sleep 2
                    done
                    docker logs --tail 30 "$CONTAINER_NAME"
                    exit 1
                '''
            }
        }
    }
}
